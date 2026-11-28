"""Live model health, feedback override tracking, and data drift monitoring."""

import math
import re
from typing import Any


# Reference distribution from Phase 5 test/train Cassandra baseline.
BASELINE_PRIORITY_DISTRIBUTION = {
    "Urgent": 0.0152,
    "High": 0.0119,
    "Normal": 0.9307,
    "Low": 0.0422,
}

TOKEN_PATTERN = re.compile(r"\b[\w][\w.-]*\b")


def compute_psi(expected: dict[str, float], actual: dict[str, float], eps: float = 1e-4) -> float:
    """Population Stability Index between baseline and live class shares."""
    psi = 0.0
    keys = set(expected.keys()) | set(actual.keys())
    for key in keys:
        e = max(float(expected.get(key, 0.0)), eps)
        a = max(float(actual.get(key, 0.0)), eps)
        psi += (a - e) * math.log(a / e)
    return round(max(0.0, psi), 4)


def classify_drift(psi: float) -> str:
    if psi >= 0.25:
        return "High"
    if psi >= 0.10:
        return "Moderate"
    return "Low"


class MonitoringService:
    """Computes live drift, human override rates, and retraining readiness."""

    def __init__(self, database: Any, model_loader: Any = None):
        self.db = database
        self.model_loader = model_loader

    def _compute_oov_rate(self, reports: list[dict]) -> float | None:
        loader = self.model_loader
        if loader is None or not getattr(loader, "loaded", False):
            return None
        priority_model = getattr(loader, "priority_model", None)
        if priority_model is None or not hasattr(priority_model, "named_steps"):
            return None
        vectorizer = priority_model.named_steps.get("tfidf")
        vocab = getattr(vectorizer, "vocabulary_", None)
        if not vocab:
            return None

        total_tokens = 0
        oov_tokens = 0
        for report in reports:
            text = f"{report.get('summary', '')} {report.get('description', '')}".lower()
            tokens = TOKEN_PATTERN.findall(text)
            total_tokens += len(tokens)
            oov_tokens += sum(1 for tok in tokens if tok not in vocab)

        if total_tokens == 0:
            return 0.0
        return round(oov_tokens / total_tokens, 4)

    async def get_drift_report(self) -> dict:
        reports = await self.db["bug_reports"].find({}).to_list(length=None)
        analyses = await self.db["bug_analyses"].find({}).to_list(length=None)
        feedbacks = await self.db["feedback"].find({}).to_list(length=None)

        # Latest analysis per bug
        analyses_sorted = sorted(
            analyses,
            key=lambda d: (d.get("analyzed_at") is None, d.get("analyzed_at")),
            reverse=True,
        )
        latest_by_bug: dict = {}
        for doc in analyses_sorted:
            latest_by_bug.setdefault(doc["bug_report_id"], doc)

        priority_counts = {label: 0 for label in BASELINE_PRIORITY_DISTRIBUTION}
        confidences: list[float] = []
        for doc in latest_by_bug.values():
            pred = doc.get("priority_prediction") or {}
            label = pred.get("predicted_priority")
            if label in priority_counts:
                priority_counts[label] += 1
            score = pred.get("predicted_class_score")
            if isinstance(score, (int, float)) and math.isfinite(score):
                confidences.append(float(score))

        analyzed_count = len(latest_by_bug)
        live_distribution = {
            label: round(count / analyzed_count, 4) if analyzed_count > 0 else 0.0
            for label, count in priority_counts.items()
        }

        priority_psi = (
            compute_psi(BASELINE_PRIORITY_DISTRIBUTION, live_distribution)
            if analyzed_count > 0
            else 0.0
        )
        drift_level = classify_drift(priority_psi)

        # Human feedback metrics
        decision_counts = {"approved": 0, "rejected": 0, "needs_revision": 0}
        priority_overrides = 0
        team_overrides = 0

        for fb in feedbacks:
            decision = fb.get("decision")
            if decision in decision_counts:
                decision_counts[decision] += 1
            if fb.get("corrected_priority"):
                priority_overrides += 1
            if fb.get("corrected_team"):
                team_overrides += 1

        fb_total = len(feedbacks)
        approval_rate = round(decision_counts["approved"] / fb_total, 4) if fb_total else None
        priority_override_rate = round(priority_overrides / fb_total, 4) if fb_total else 0.0
        team_override_rate = round(team_overrides / fb_total, 4) if fb_total else 0.0

        oov_rate = self._compute_oov_rate(reports)
        avg_confidence = (
            round(sum(confidences) / len(confidences), 4) if confidences else None
        )

        # Retraining recommendation rules
        reasons = []
        if priority_psi >= 0.25 and analyzed_count >= 10:
            reasons.append(f"High priority distribution shift (PSI={priority_psi}).")
        if fb_total >= 5 and priority_override_rate >= 0.25:
            reasons.append(
                f"High human priority override rate ({round(priority_override_rate * 100, 1)}%)."
            )
        if fb_total >= 20:
            reasons.append(f"{fb_total} labeled human feedback records available for retraining.")
        if oov_rate is not None and oov_rate >= 0.45:
            reasons.append(f"Elevated vocabulary OOV rate ({round(oov_rate * 100, 1)}%).")

        retraining_recommended = len(reasons) > 0

        return {
            "summary": {
                "total_reports": len(reports),
                "analyzed_reports": analyzed_count,
                "resolved_reports": sum(1 for r in reports if r.get("status") == "Resolved"),
                "feedback_records": fb_total,
                "average_priority_confidence": avg_confidence,
                "vocabulary_oov_rate": oov_rate,
            },
            "priority_drift": {
                "psi": priority_psi,
                "drift_level": drift_level,
                "baseline_distribution": BASELINE_PRIORITY_DISTRIBUTION,
                "live_distribution": live_distribution,
                "live_counts": priority_counts,
            },
            "human_feedback": {
                "decisions": decision_counts,
                "approval_rate": approval_rate,
                "priority_overrides": priority_overrides,
                "priority_override_rate": priority_override_rate,
                "team_overrides": team_overrides,
                "team_override_rate": team_override_rate,
            },
            "retraining": {
                "recommended": retraining_recommended,
                "reasons": reasons or ["Model metrics are within expected thresholds."],
            },
        }
