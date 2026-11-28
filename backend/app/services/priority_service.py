
"""
BugWise - Priority Prediction Service

Uses the existing Phase 3 trained model
to predict the priority of a new bug report.
"""

from app.utils.text_preprocessing import build_priority_input


# ============================================================
# PRIORITY PREDICTION
# ============================================================

def predict_priority(summary, description, priority_model):
    """
    Predict the priority of a software bug.

    Parameters:
        summary:
            Bug report summary.

        description:
            Bug report description.

        priority_model:
            Previously loaded TF-IDF + Logistic
            Regression pipeline.

    Returns:
        Dictionary containing the predicted priority
        and model score distribution.
    """

    # --------------------------------------------------------
    # 1. VALIDATE MODEL
    # --------------------------------------------------------

    if priority_model is None:

        raise RuntimeError(
            "Priority model is not available."
        )

    # --------------------------------------------------------
    # 2. PREPROCESS BUG REPORT TEXT
    # --------------------------------------------------------

    combined_text = build_priority_input(
        summary,
        description
    )

    if not combined_text:

        raise ValueError(
            "Summary and description cannot both be empty."
        )

    # --------------------------------------------------------
    # 3. GENERATE PRIORITY PREDICTION
    # --------------------------------------------------------

    predicted_priority = priority_model.predict(
        [combined_text]
    )[0]

    # --------------------------------------------------------
    # 4. CALCULATE MODEL CLASS SCORES
    # --------------------------------------------------------

    probabilities = priority_model.predict_proba(
        [combined_text]
    )[0]

    classes = priority_model.classes_

    class_scores = {
        str(label): round(float(score), 4)
        for label, score in zip(classes, probabilities)
    }

    # Highest model score for the selected prediction.
    predicted_score = class_scores[str(predicted_priority)]

    # --------------------------------------------------------
    # 5. PREPARE RESPONSE
    # --------------------------------------------------------

    return {
        "predicted_priority": str(predicted_priority),

        "predicted_class_score": predicted_score,

        "class_scores": class_scores,

        "score_note": (
            "These are model probability estimates, "
            "not independently calibrated confidence scores."
        )
    }
