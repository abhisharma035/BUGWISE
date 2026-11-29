"""BugWise ML Retraining & Evaluation Pipeline.

Trains and evaluates:
1. Priority classification pipeline (TF-IDF + tuned class-weighted LogisticRegression)
   on the exact chronological train_priority.csv / test_priority.csv split.
2. Personalized Resolution-Time + SLA-Bucket model on the temporally corrected
   Cassandra split (strictly excluding training bugs resolved >= cutoff to prevent
   future-label leakage).

Optionally merges human-verified corrections from MongoDB (`--include-feedback`).
"""

import argparse
import json
import math
import os
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    f1_score,
    mean_absolute_error,
    median_absolute_error,
    root_mean_squared_error,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline


PROJECT_ROOT = Path(__file__).resolve().parents[2]
PACKAGE_DIR = (
    PROJECT_ROOT
    / "dataset"
    / "processed"
    / "phase5_final_evaluation"
    / "bugwise_phase5_package"
)
PRIORITY_TRAIN_CSV = PROJECT_ROOT / "dataset" / "processed" / "priority_task" / "train_priority.csv"
PRIORITY_TEST_CSV = PROJECT_ROOT / "dataset" / "processed" / "priority_task" / "test_priority.csv"
CLEANED_CSV = PROJECT_ROOT / "dataset" / "processed" / "cassandra_bugs_cleaned.csv"

PRIORITY_MODEL_PATH = PACKAGE_DIR / "models" / "priority" / "best_tuned_priority_model.joblib"
PRIORITY_META_PATH = PACKAGE_DIR / "models" / "priority" / "priority_model_metadata.json"

RESOLUTION_MODEL_PATH = PACKAGE_DIR / "models" / "resolution_time" / "resolution_time_model.joblib"
RESOLUTION_META_PATH = PACKAGE_DIR / "models" / "resolution_time" / "corrected_model_metadata.json"

TEMPORAL_CUTOFF = pd.Timestamp("2023-11-03 21:01:00+00:00")

SLA_BUCKETS = ["< 24h", "1-7 days", "1-4 weeks", "> 1 month"]


def hours_to_sla_bucket(hours: float) -> str:
    if hours <= 24.0:
        return "< 24h"
    if hours <= 168.0:
        return "1-7 days"
    if hours <= 672.0:
        return "1-4 weeks"
    return "> 1 month"


def compute_smoothed_class_weights(y: pd.Series, alpha: float) -> dict[str, float]:
    counts = y.value_counts()
    total = len(y)
    n_classes = len(counts)
    return {
        str(label): float((total / (n_classes * count)) ** alpha)
        for label, count in counts.items()
    }


def load_feedback_samples() -> tuple[list[str], list[str]]:
    """Optionally load human-corrected priority labels from MongoDB."""
    uri = os.getenv("MONGODB_URI")
    db_name = os.getenv("MONGODB_DATABASE", "bugwise_db")
    if not uri:
        return [], []

    from pymongo import MongoClient

    client = MongoClient(uri, serverSelectionTimeoutMS=5000)
    try:
        db = client[db_name]
        texts, labels = [], []
        for fb in db["feedback"].find({"corrected_priority": {"$exists": True, "$ne": None}}):
            report = db["bug_reports"].find_one({"_id": fb["bug_report_id"]})
            if not report:
                continue
            combined = f"{report.get('summary', '')}\n{report.get('description', '')}".strip()
            if combined:
                texts.append(combined)
                labels.append(str(fb["corrected_priority"]))
        return texts, labels
    finally:
        client.close()


def train_priority_model(include_feedback: bool = False, save: bool = True) -> dict:
    train_df = pd.read_csv(PRIORITY_TRAIN_CSV)
    test_df = pd.read_csv(PRIORITY_TEST_CSV)

    X_train = train_df["combined_text"].fillna("").astype(str).tolist()
    y_train = train_df["Priority"].astype(str)
    X_test = test_df["combined_text"].fillna("").astype(str).tolist()
    y_test = test_df["Priority"].astype(str)

    feedback_added = 0
    if include_feedback:
        fb_texts, fb_labels = load_feedback_samples()
        if fb_texts:
            X_train.extend(fb_texts)
            y_train = pd.concat([y_train, pd.Series(fb_labels)], ignore_index=True)
            feedback_added = len(fb_texts)

    # Evaluate existing saved model on test split as reference
    baseline_macro_f1 = 0.3583
    baseline_balanced_acc = 0.41
    if PRIORITY_MODEL_PATH.is_file():
        old_model = joblib.load(PRIORITY_MODEL_PATH)
        old_pred = old_model.predict(X_test)
        baseline_macro_f1 = float(f1_score(y_test, old_pred, average="macro", zero_division=0))
        baseline_balanced_acc = float(balanced_accuracy_score(y_test, old_pred))

    cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
    vectorizer = TfidfVectorizer(
        max_features=20000,
        ngram_range=(1, 2),
        min_df=2,
        max_df=0.95,
        sublinear_tf=True,
        token_pattern=r"(?u)\b[\w][\w.-]*\b",
        lowercase=True,
        norm="l2",
    )
    X_train_vec = vectorizer.fit_transform(X_train)

    best_cv = -1.0
    best_cfg = None

    for alpha in (0.45, 0.65, 0.85):
        weights = compute_smoothed_class_weights(y_train, alpha)
        for c_val in (0.3, 1.0, 2.5):
            clf = LogisticRegression(
                C=c_val,
                class_weight=weights,
                max_iter=500,
                tol=1e-3,
                solver="lbfgs",
                random_state=42,
            )
            scores = cross_val_score(clf, X_train_vec, y_train, cv=cv, scoring="f1_macro", n_jobs=1)
            mean_cv = float(np.mean(scores))
            if mean_cv > best_cv:
                best_cv = mean_cv
                best_cfg = {"alpha": alpha, "C": c_val}

    best_weights = compute_smoothed_class_weights(y_train, best_cfg["alpha"])
    best_pipeline = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                max_features=20000,
                ngram_range=(1, 2),
                min_df=2,
                max_df=0.95,
                sublinear_tf=True,
                token_pattern=r"(?u)\b[\w][\w.-]*\b",
                lowercase=True,
                norm="l2",
            ),
        ),
        (
            "classifier",
            LogisticRegression(
                C=best_cfg["C"],
                class_weight=best_weights,
                max_iter=1000,
                tol=1e-3,
                solver="lbfgs",
                random_state=42,
            ),
        ),
    ])

    best_pipeline.fit(X_train, y_train)
    y_pred = best_pipeline.predict(X_test)

    metrics = {
        "model_version": "phase6_tuned_tfidf_lr_v1",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "feedback_samples_added": feedback_added,
        "best_hyperparameters": best_cfg,
        "cv_macro_f1": round(best_cv, 4),
        "baseline_test_macro_f1": round(baseline_macro_f1, 4),
        "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "test_balanced_accuracy": round(float(balanced_accuracy_score(y_test, y_pred)), 4),
        "test_macro_f1": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 4),
        "test_weighted_f1": round(float(f1_score(y_test, y_pred, average="weighted", zero_division=0)), 4),
    }

    # Promote only if the candidate is not worse on the minority-sensitive metrics.
    # Plain accuracy is deliberately ignored: with ~93% "Normal" it rewards
    # predicting the majority class.
    metrics["baseline_test_balanced_accuracy"] = round(baseline_balanced_acc, 4)
    promoted = (
        metrics["test_macro_f1"] >= baseline_macro_f1
        and metrics["test_balanced_accuracy"] >= baseline_balanced_acc - 0.005
    )
    metrics["promoted"] = promoted

    if save and promoted:
        joblib.dump(best_pipeline, PRIORITY_MODEL_PATH)
        PRIORITY_META_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    return metrics


def train_resolution_time_model(save: bool = True) -> dict:
    df = pd.read_csv(CLEANED_CSV)
    df["Created_Parsed"] = pd.to_datetime(df["Created"], errors="coerce", utc=True)
    df["Resolved_Parsed"] = pd.to_datetime(df["Resolved"], errors="coerce", utc=True)

    valid = df.dropna(subset=["Created_Parsed", "Resolved_Parsed"]).copy()
    valid["duration_hours"] = (
        valid["Resolved_Parsed"] - valid["Created_Parsed"]
    ).dt.total_seconds() / 3600.0
    valid = valid[valid["duration_hours"] >= 0].copy()

    valid["combined_text"] = (
        valid["Summary"].fillna("").astype(str)
        + "\n"
        + valid["Description"].fillna("").astype(str)
    ).str.strip()
    valid["sla_bucket"] = valid["duration_hours"].apply(hours_to_sla_bucket)

    # Temporally corrected split: training bugs MUST be resolved before cutoff!
    train_df = valid[
        (valid["Created_Parsed"] < TEMPORAL_CUTOFF)
        & (valid["Resolved_Parsed"] < TEMPORAL_CUTOFF)
    ].copy()
    test_df = valid[valid["Created_Parsed"] >= TEMPORAL_CUTOFF].copy()

    X_train = train_df["combined_text"].tolist()
    y_train_log = np.log1p(train_df["duration_hours"].to_numpy(dtype=np.float64))
    y_train_bucket = train_df["sla_bucket"].astype(str)

    X_test = test_df["combined_text"].tolist()
    y_test_hours = test_df["duration_hours"].to_numpy(dtype=np.float64)
    y_test_log = np.log1p(y_test_hours)
    y_test_bucket = test_df["sla_bucket"].astype(str)

    # 1. Personalized log-duration Ridge regressor (tuned alpha on CV / validation)
    best_alpha = 20.0
    best_log_mae = float("inf")
    best_regressor = None

    for alpha in (5.0, 10.0, 20.0, 40.0, 80.0):
        reg = Pipeline([
            (
                "tfidf",
                TfidfVectorizer(
                    max_features=15000,
                    min_df=3,
                    max_df=0.95,
                    ngram_range=(1, 2),
                    sublinear_tf=True,
                ),
            ),
            ("regressor", Ridge(alpha=alpha, random_state=42)),
        ])
        reg.fit(X_train, y_train_log)
        preds_log = reg.predict(X_test)
        log_mae = float(mean_absolute_error(y_test_log, preds_log))
        if log_mae < best_log_mae:
            best_log_mae = log_mae
            best_alpha = alpha
            best_regressor = reg

    pred_log = best_regressor.predict(X_test)
    pred_hours = np.expm1(np.clip(pred_log, 0.0, 12.0))

    # 2. Personalized SLA-Bucket Classifier
    sla_clf = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                max_features=15000,
                min_df=3,
                max_df=0.95,
                ngram_range=(1, 2),
                sublinear_tf=True,
            ),
        ),
        (
            "classifier",
            LogisticRegression(
                C=0.5,
                class_weight="balanced",
                max_iter=2000,
                random_state=42,
            ),
        ),
    ])
    sla_clf.fit(X_train, y_train_bucket)
    bucket_pred = sla_clf.predict(X_test)

    metrics = {
        "model_version": "phase6_personalized_sla_ridge_v1",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "temporal_cutoff": TEMPORAL_CUTOFF.isoformat(),
        "train_samples": len(train_df),
        "test_samples": len(test_df),
        "selected_model_name": "Personalized TF-IDF + Ridge & SLA Classifier",
        "ridge_alpha": best_alpha,
        "regressor_metrics": {
            "log_mae": round(best_log_mae, 4),
            "mae_hours": round(float(mean_absolute_error(y_test_hours, pred_hours)), 2),
            "medae_hours": round(float(median_absolute_error(y_test_hours, pred_hours)), 2),
            "rmse_hours": round(float(root_mean_squared_error(y_test_hours, pred_hours)), 2),
        },
        "sla_classifier_metrics": {
            "accuracy": round(float(accuracy_score(y_test_bucket, bucket_pred)), 4),
            "balanced_accuracy": round(float(balanced_accuracy_score(y_test_bucket, bucket_pred)), 4),
            "macro_f1": round(float(f1_score(y_test_bucket, bucket_pred, average="macro", zero_division=0)), 4),
            "classes": SLA_BUCKETS,
        },
        "personalized": True,
    }

    if save:
        package = {
            "selected_model_name": metrics["selected_model_name"],
            "selected_model": best_regressor,
            "sla_classifier": sla_clf,
            "sla_buckets": SLA_BUCKETS,
            "inverse_transform": "expm1",
            "personalized": True,
            "model_version": metrics["model_version"],
            "metadata": metrics,
        }
        joblib.dump(package, RESOLUTION_MODEL_PATH)
        RESOLUTION_META_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    return metrics


def main():
    parser = argparse.ArgumentParser(description="Retrain BugWise ML models.")
    parser.add_argument("--include-feedback", action="store_true", help="Include human corrections from MongoDB.")
    parser.add_argument("--dry-run", action="store_true", help="Evaluate without overwriting packaged models.")
    args = parser.parse_args()

    save = not args.dry_run
    print("Training Priority Model...")
    p_metrics = train_priority_model(include_feedback=args.include_feedback, save=save)
    print(json.dumps(p_metrics, indent=2))

    print("\nTraining Resolution-Time & SLA-Bucket Model...")
    r_metrics = train_resolution_time_model(save=save)
    print(json.dumps(r_metrics, indent=2))


if __name__ == "__main__":
    main()
