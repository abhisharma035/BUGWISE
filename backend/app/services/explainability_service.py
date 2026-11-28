"""Explain priority predictions using the linear model's term weights.

For the TF-IDF + Logistic Regression pipeline, each term's contribution
to a class score is ``tfidf_value * coefficient``. Positive values push
the prediction toward the class; negative values push away from it.
This needs no extra dependency and matches what SHAP's linear explainer
reports (up to the background-mean offset).
"""

from app.utils.text_preprocessing import build_priority_input


def explain_priority(summary, description, priority_model, top_n=8):
    if priority_model is None:
        raise RuntimeError("Priority model is not available.")

    text = build_priority_input(summary, description)

    if not text:
        raise ValueError("Summary and description cannot both be empty.")

    vectorizer = priority_model.named_steps["tfidf"]
    classifier = priority_model.named_steps["classifier"]

    matrix = vectorizer.transform([text])
    predicted = str(priority_model.predict([text])[0])
    classes = [str(label) for label in classifier.classes_]

    class_index = classes.index(predicted)

    coefficients = classifier.coef_
    if coefficients.shape[0] == 1:
        # Binary classifier: single coefficient row for classes_[1].
        row = coefficients[0] if class_index == 1 else -coefficients[0]
    else:
        row = coefficients[class_index]

    names = vectorizer.get_feature_names_out()
    present = matrix.nonzero()[1]

    contributions = sorted(
        (
            (str(names[i]), float(matrix[0, i] * row[i]))
            for i in present
        ),
        key=lambda item: item[1],
    )

    supporting = [
        {"term": term, "contribution": round(value, 4)}
        for term, value in reversed(contributions)
        if value > 0
    ][:top_n]

    opposing = [
        {"term": term, "contribution": round(value, 4)}
        for term, value in contributions
        if value < 0
    ][:top_n]

    return {
        "predicted_priority": predicted,
        "supporting_terms": supporting,
        "opposing_terms": opposing,
        "method": "linear term contribution (tfidf x coefficient)",
        "note": (
            "Explains the model's behaviour on the text; "
            "it is not evidence of causation."
        ),
    }
