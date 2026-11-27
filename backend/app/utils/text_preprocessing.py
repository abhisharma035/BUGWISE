
"""
BugWise - Text Preprocessing Utilities

Reproduces the Phase 2 text normalization logic
used to prepare bug reports for ML prediction.
"""

import html
import re

import pandas as pd


# ============================================================
# NORMALIZE BUG REPORT TEXT
# ============================================================

def normalize_bug_text(text):
    """
    Normalize a bug report text field.

    Operations:
        1. Handle missing values.
        2. Decode HTML entities.
        3. Replace escaped line breaks and tabs.
        4. Replace actual line breaks and tabs.
        5. Collapse repeated whitespace.
        6. Remove leading and trailing spaces.
    """

    # Handle missing values.
    if pd.isna(text):
        return ""

    # Convert input into a string.
    text = str(text)

    # Decode HTML entities.
    text = html.unescape(text)

    # Replace escaped line breaks and tabs.
    text = (
        text.replace("\\r\\n", " ")
            .replace("\\n", " ")
            .replace("\\r", " ")
            .replace("\\t", " ")
    )

    # Replace actual line breaks, carriage returns,
    # and tabs with spaces.
    text = re.sub(r"[\r\n\t]+", " ", text)

    # Collapse repeated whitespace.
    text = re.sub(r"\s+", " ", text)

    # Remove leading and trailing whitespace.
    return text.strip()


# ============================================================
# BUILD PRIORITY MODEL INPUT
# ============================================================

def build_priority_input(summary, description):
    """
    Construct the exact combined_text representation
    used during Phase 3 priority model training.
    """

    summary_normalized = normalize_bug_text(summary)

    description_normalized = normalize_bug_text(
        description
    )

    combined_text = (
        summary_normalized
        + " "
        + description_normalized
    ).strip()

    return combined_text
