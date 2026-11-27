
"""
BugWise - Resolution-Time Estimation Service

Uses the corrected Phase 5 median baseline model
to estimate historical bug-resolution duration.
"""

import math


# ============================================================
# RESOLUTION-TIME ESTIMATION
# ============================================================

def estimate_resolution_time(resolution_package):
    """
    Generate a baseline resolution-time estimate.

    Parameters:
        resolution_package:
            Dictionary containing the saved resolution
            model and its metadata.

    Returns:
        Dictionary containing estimated hours and days.

    Important:
        The selected DummyRegressor produces a constant
        baseline estimate. It does not use bug-specific
        text or numerical features.
    """

    # --------------------------------------------------------
    # 1. VALIDATE MODEL PACKAGE
    # --------------------------------------------------------

    if not isinstance(resolution_package, dict):

        raise TypeError(
            "Invalid resolution-time model package."
        )

    if "selected_model" not in resolution_package:

        raise ValueError(
            "Selected resolution model is missing."
        )

    # --------------------------------------------------------
    # 2. GET SELECTED MODEL
    # --------------------------------------------------------

    model = resolution_package["selected_model"]

    if model is None or not hasattr(model, "predict"):

        raise RuntimeError(
            "Resolution-time model is unavailable."
        )

    # --------------------------------------------------------
    # 3. GENERATE LOG-SCALE BASELINE PREDICTION
    # --------------------------------------------------------

    log_prediction = float(
        model.predict([[0.0]])[0]
    )

    if not math.isfinite(log_prediction):

        raise ValueError(
            "Model returned an invalid prediction."
        )

    # --------------------------------------------------------
    # 4. REVERSE LOG1P TRANSFORMATION
    # --------------------------------------------------------

    if resolution_package.get("inverse_transform") != "expm1":

        raise ValueError(
            "Unexpected resolution target transformation."
        )

    estimated_hours = math.expm1(log_prediction)

    if not math.isfinite(estimated_hours) or estimated_hours < 0:

        raise ValueError(
            "Invalid resolution-time estimate."
        )

    # Convert hours into days.
    estimated_days = estimated_hours / 24

    # --------------------------------------------------------
    # 5. PREPARE RESPONSE
    # --------------------------------------------------------

    return {
        "selected_model": resolution_package[
            "selected_model_name"
        ],

        "estimated_hours": round(
            estimated_hours, 2
        ),

        "estimated_days": round(
            estimated_days, 2
        ),

        "personalized_estimate": False,

        "estimate_note": (
            "Experimental historical baseline. "
            "The selected DummyRegressor produces a constant "
            "estimate and does not use bug-specific features."
        )
    }
