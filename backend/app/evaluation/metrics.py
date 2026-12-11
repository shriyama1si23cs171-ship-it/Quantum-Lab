"""
Evaluation metrics for classification experiments.
"""

import numpy as np
from typing import Dict, Any, List
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
)


def compute_classification_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    training_time: float = 0.0,
    prediction_time: float = 0.0,
    zero_division: int = 0,
) -> Dict[str, Any]:
    """
    Compute full classification metrics.

    Parameters
    ----------
    y_true : array-like
        Ground-truth labels.
    y_pred : array-like
        Predicted labels.
    training_time, prediction_time : float
        Wall-clock times.

    Returns
    -------
    dict with accuracy, precision, recall, f1_score, confusion_matrix,
    classification_report, training_time, prediction_time.
    """
    labels = sorted(list(set(np.unique(y_true)) | set(np.unique(y_pred))))
    average = "binary" if len(labels) == 2 else "macro"

    accuracy = float(accuracy_score(y_true, y_pred))
    precision = float(precision_score(y_true, y_pred, average=average, zero_division=zero_division))
    recall = float(recall_score(y_true, y_pred, average=average, zero_division=zero_division))
    f1 = float(f1_score(y_true, y_pred, average=average, zero_division=zero_division))

    cm = confusion_matrix(y_true, y_pred, labels=labels).tolist()
    report = classification_report(y_true, y_pred, output_dict=True, zero_division=zero_division)

    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1_score": f1,
        "confusion_matrix": cm,
        "classification_report": report,
        "training_time": training_time,
        "prediction_time": prediction_time,
        "total_time": training_time + prediction_time,
        "n_correct": int(np.sum(np.array(y_true) == np.array(y_pred))),
        "n_total": len(y_true),
    }
