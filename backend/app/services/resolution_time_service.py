
"""
BugWise - Resolution-Time Estimation Service

Supports both:
- Personalized TF-IDF + Ridge duration regressor with SLA-bucket classification
  (Phase 6 temporally corrected model).
- Legacy Phase 5 constant DummyRegressor median baseline (backward compatible).
"""

import math

from app.utils.text_preprocessing import build_priority_input


def hours_to_sla_bucket(hours: float) -> str:
    if hours <= 24.0:
        return "< 24h"
    if hours <= 168.0:
        return "1-7 days"
    if hours <= 672.0:
        return "1-4 weeks"
    return "> 1 month"


def estimate_resolution_time(
    resolution_package,
    summary: str = "",
    description: str = "",
):
    """Generate a personalized (or baseline) resolution-time and SLA estimate."""

    if not isinstance(resolution_package, dict):
        raise TypeError("Invalid resolution-time model package.")

    if "selected_model" not in resolution_package:
        raise ValueError("Selected resolution model is missing.")

    model = resolution_package["selected_model"]
    if model is None or not hasattr(model, "predict"):
        raise RuntimeError("Resolution-time model is unavailable.")

    is_personalized = bool(resolution_package.get("personalized", False))

    if is_personalized:
        combined_text = build_priority_input(summary, description) or "general bug report"
        log_prediction = float(model.predict([combined_text])[0])
        log_prediction = max(0.0, min(log_prediction, 12.0))
    else:
        log_prediction = float(model.predict([[0.0]])[0])

    if not math.isfinite(log_prediction):
        raise ValueError("Model returned an invalid prediction.")

    if resolution_package.get("inverse_transform") != "expm1":
        raise ValueError("Unexpected resolution target transformation.")

    estimated_hours = math.expm1(log_prediction)
    if not math.isfinite(estimated_hours) or estimated_hours < 0:
        raise ValueError("Invalid resolution-time estimate.")

    estimated_days = estimated_hours / 24.0

    sla_bucket = hours_to_sla_bucket(estimated_hours)
    sla_probabilities = None

    sla_clf = resolution_package.get("sla_classifier")
    if is_personalized and sla_clf is not None and hasattr(sla_clf, "predict_proba"):
        combined_text = build_priority_input(summary, description) or "general bug report"
        probs = sla_clf.predict_proba([combined_text])[0]
        classes = [str(c) for c in sla_clf.classes_]
        sla_probabilities = {
            label: round(float(score), 4)
            for label, score in zip(classes, probs)
        }
        sla_bucket = str(sla_clf.predict([combined_text])[0])

    note = (
        "Personalized estimate from temporally corrected TF-IDF + Ridge duration "
        "regression and SLA-bucket classification."
        if is_personalized
        else (
            "Experimental historical baseline. "
            "The selected DummyRegressor produces a constant "
            "estimate and does not use bug-specific features."
        )
    )

    return {
        "selected_model": resolution_package["selected_model_name"],
        "estimated_hours": round(estimated_hours, 2),
        "estimated_days": round(estimated_days, 2),
        "sla_bucket": sla_bucket,
        "sla_bucket_probabilities": sla_probabilities,
        "personalized_estimate": is_personalized,
        "estimate_note": note,
    }
