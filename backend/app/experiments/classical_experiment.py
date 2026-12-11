"""
Classical SVM baseline experiment runner.
"""

import time
import numpy as np
import logging
from typing import Dict, Any, Optional

from app.services.dataset_service import load_dataset, prepare_data
from app.classical_engine.models import train_linear_svm, train_rbf_svm, predict_model
from app.evaluation.metrics import compute_classification_metrics
from sklearn.preprocessing import LabelEncoder

logger = logging.getLogger(__name__)


def run_classical_experiment(
    dataset_name: str,
    n_samples: int,
    n_features: int,
    noise: float,
    test_size: float,
    random_seed: int,
    kernel_type: str = "rbf",
    C: Optional[float] = None,
    gamma: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Full classical SVM experiment pipeline.
    """
    total_start = time.time()

    # Load data
    X, y, feature_names = load_dataset(
        name=dataset_name,
        n_samples=n_samples,
        n_features=n_features,
        noise=noise,
        random_seed=random_seed,
    )

    # Prepare
    prepared = prepare_data(
        X=X,
        y=y,
        test_size=test_size,
        random_seed=random_seed,
        scaling="standard",
    )

    X_train = prepared["X_train"]
    X_test = prepared["X_test"]
    y_train = prepared["y_train"]
    y_test = prepared["y_test"]

    # Train
    if kernel_type == "linear":
        model, training_time, config = train_linear_svm(
            X_train, y_train, C=C, random_state=random_seed
        )
    elif kernel_type == "rbf":
        model, training_time, config = train_rbf_svm(
            X_train, y_train, C=C, gamma=gamma, random_state=random_seed
        )
    else:
        raise ValueError(f"Unknown kernel type: {kernel_type}")

    # Predict
    y_pred, prediction_time = predict_model(model, X_test)

    # The labels from SVC are already in original encoded form from LabelEncoder
    le = prepared["label_encoder"]
    y_test_decoded = le.inverse_transform(y_test)
    y_pred_decoded = le.inverse_transform(y_pred)

    # Evaluate
    metrics = compute_classification_metrics(
        y_true=y_test_decoded,
        y_pred=y_pred_decoded,
        training_time=training_time,
        prediction_time=prediction_time,
    )

    total_time = time.time() - total_start

    return {
        "experiment_type": f"classical_{kernel_type}_svm",
        "dataset": {
            "name": dataset_name,
            "n_samples": n_samples,
            "n_train": prepared["n_train"],
            "n_test": prepared["n_test"],
            "n_features": prepared["n_features"],
            "feature_names": feature_names,
            "classes": prepared["classes"],
        },
        "classical_config": config,
        "metrics": metrics,
        "total_time": round(total_time, 4),
    }
