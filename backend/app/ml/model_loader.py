
"""
BugWise - Central ML Model Loader

Loads the trained Phase 5 model artifacts once
and makes them available to backend services.
"""

from pathlib import Path

import joblib


# ============================================================
# PROJECT AND MODEL PACKAGE PATHS
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[3]

PACKAGE_DIR = (
    PROJECT_ROOT
    / "dataset"
    / "processed"
    / "phase5_final_evaluation"
    / "bugwise_phase5_package"
)


class ModelLoader:

    """
    Central loader for all trained BugWise ML models.

    Models:
        1. Priority classification
        2. Resolution-time estimation
        3. Duplicate bug detection
    """

    def __init__(self):

        self.priority_model = None

        self.resolution_model = None

        self.duplicate_model = None

        self.loaded = False

        self.package_dir = PACKAGE_DIR

    # --------------------------------------------------------
    # LOAD ALL MODELS
    # --------------------------------------------------------

    def load_all(self):

        print("\n===== BUGWISE MODEL LOADING =====")

        # Define exact model paths.

        priority_path = (
            self.package_dir
            / "models"
            / "priority"
            / "best_tuned_priority_model.joblib"
        )

        resolution_path = (
            self.package_dir
            / "models"
            / "resolution_time"
            / "resolution_time_model.joblib"
        )

        duplicate_path = (
            self.package_dir
            / "models"
            / "duplicate_detection"
            / "duplicate_detection_model.joblib"
        )

        model_paths = {
            "Priority": priority_path,
            "Resolution Time": resolution_path,
            "Duplicate Detection": duplicate_path
        }

        # ----------------------------------------------------
        # VERIFY ALL MODEL FILES BEFORE LOADING
        # ----------------------------------------------------

        for model_name, model_path in model_paths.items():

            if not model_path.is_file():

                raise FileNotFoundError(
                    f"{model_name} model not found: "
                    f"{model_path}"
                )

        # ----------------------------------------------------
        # LOAD MODELS INTO TEMPORARY VARIABLES
        # ----------------------------------------------------
        # This avoids partially updating the loader if
        # one of the model files fails to load.

        print("\nLoading Priority Model...")

        priority_model = joblib.load(
            priority_path
        )

        print("Priority model loaded.")

        print("\nLoading Resolution-Time Model...")

        resolution_model = joblib.load(
            resolution_path
        )

        print("Resolution-time model loaded.")

        print("\nLoading Duplicate Detection Model...")

        duplicate_model = joblib.load(
            duplicate_path
        )

        print("Duplicate detection model loaded.")

        # ----------------------------------------------------
        # VALIDATE PRIORITY MODEL
        # ----------------------------------------------------

        if not hasattr(priority_model, "predict"):

            raise TypeError(
                "Priority model does not support prediction."
            )

        if not hasattr(priority_model, "predict_proba"):

            raise TypeError(
                "Priority model does not support predict_proba."
            )

        if not hasattr(priority_model, "named_steps"):

            raise TypeError(
                "Priority model is not the expected pipeline."
            )

        required_priority_steps = {
            "tfidf",
            "classifier"
        }

        if not required_priority_steps.issubset(
            priority_model.named_steps
        ):

            raise ValueError(
                "Priority model pipeline structure mismatch."
            )

        # ----------------------------------------------------
        # VALIDATE RESOLUTION MODEL
        # ----------------------------------------------------

        required_resolution_keys = {
            "selected_model_name",
            "selected_model",
            "ridge_model",
            "baseline_model",
            "numeric_features",
            "text_fields"
        }

        if not isinstance(resolution_model, dict):

            raise TypeError(
                "Resolution model must be a dictionary."
            )

        if not required_resolution_keys.issubset(
            resolution_model.keys()
        ):

            raise ValueError(
                "Resolution model dictionary is incomplete."
            )

        selected_resolution_model = (
            resolution_model["selected_model"]
        )

        if not hasattr(
            selected_resolution_model,
            "predict"
        ):

            raise TypeError(
                "Selected resolution model cannot predict."
            )

        # ----------------------------------------------------
        # VALIDATE DUPLICATE MODEL
        # ----------------------------------------------------

        required_duplicate_keys = {
            "word_vectorizer",
            "char_vectorizer",
            "feature_matrix",
            "index_records",
            "historical_cutoff",
            "thresholds",
            "maximum_candidates"
        }

        if not isinstance(duplicate_model, dict):

            raise TypeError(
                "Duplicate model must be a dictionary."
            )

        if not required_duplicate_keys.issubset(
            duplicate_model.keys()
        ):

            raise ValueError(
                "Duplicate detection model is incomplete."
            )

        feature_matrix = (
            duplicate_model["feature_matrix"]
        )

        index_records = (
            duplicate_model["index_records"]
        )

        if feature_matrix.shape[0] != len(index_records):

            raise ValueError(
                "Duplicate feature matrix and record counts "
                "do not match."
            )

        # ----------------------------------------------------
        # STORE VALIDATED MODELS
        # ----------------------------------------------------

        self.priority_model = priority_model

        self.resolution_model = resolution_model

        self.duplicate_model = duplicate_model

        self.loaded = True

        print("\n===== ALL BUGWISE MODELS LOADED =====")

        print("Priority: Ready")

        print(
            "Resolution Time:",
            resolution_model["selected_model_name"]
        )

        print("Duplicate Detection: Ready")

        return self.get_status()

    # --------------------------------------------------------
    # MODEL STATUS
    # --------------------------------------------------------

    def get_status(self):

        return {
            "loaded": self.loaded,
            "priority_model": (
                self.priority_model is not None
            ),
            "resolution_time_model": (
                self.resolution_model is not None
            ),
            "duplicate_detection_model": (
                self.duplicate_model is not None
            ),
            "selected_resolution_model": (
                self.resolution_model[
                    "selected_model_name"
                ]
                if self.resolution_model is not None
                else None
            )
        }


# ============================================================
# GLOBAL MODEL LOADER INSTANCE
# ============================================================

model_loader = ModelLoader()
