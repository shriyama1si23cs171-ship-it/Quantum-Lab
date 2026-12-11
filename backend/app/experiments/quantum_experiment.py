"""
Quantum kernel experiment runner.
Runs a full quantum kernel SVM experiment and returns structured results.
"""

import time
import numpy as np
import logging
from typing import Dict, Any

from app.services.dataset_service import load_dataset, prepare_data
from app.quantum_engine.kernel import (
    compute_quantum_kernel_matrix,
    validate_kernel_matrix,
    compute_kernel_statistics,
)
from app.quantum_engine.classifier import train_quantum_svm, predict_quantum_svm
from app.evaluation.metrics import compute_classification_metrics

logger = logging.getLogger(__name__)


def run_quantum_kernel_experiment(
    dataset_name: str,
    n_samples: int,
    n_features: int,
    noise: float,
    test_size: float,
    random_seed: int,
    n_qubits: int,
    circuit_depth: int,
    input_scaling: float,
    feature_map_type: str,
    svm_c: float = 1.0,
) -> Dict[str, Any]:
    """
    Full quantum kernel SVM experiment pipeline.

    1. Load dataset
    2. Prepare (split + scale)
    3. Compute quantum kernel matrices
    4. Train quantum SVM
    5. Predict
    6. Evaluate
    7. Return structured results
    """
    total_start = time.time()

    # 1. Load data
    X, y, feature_names = load_dataset(
        name=dataset_name,
        n_samples=min(n_samples, 40),  # Hard cap: 40 samples = fast kernel matrix
        n_features=n_features,
        noise=noise,
        random_seed=random_seed,
    )

    # 2. Prepare — features must match n_qubits
    prepared = prepare_data(
        X=X,
        y=y,
        test_size=test_size,
        random_seed=random_seed,
        target_n_features=n_qubits,
        scaling="standard",
    )

    X_train = prepared["X_train"]
    X_test = prepared["X_test"]
    y_train = prepared["y_train"]
    y_test = prepared["y_test"]

    actual_features = X_train.shape[1]
    if actual_features != n_qubits:
        raise ValueError(
            f"After preparation, feature count ({actual_features}) != n_qubits ({n_qubits}). "
            f"Adjust dataset or qubit configuration."
        )

    # 3. Compute kernel matrices
    K_train, K_test, kernel_meta = compute_quantum_kernel_matrix(
        X_train=X_train,
        X_test=X_test,
        n_qubits=n_qubits,
        circuit_depth=circuit_depth,
        input_scaling=input_scaling,
        feature_map_type=feature_map_type,
    )

    # 4. Validate kernel
    validation = validate_kernel_matrix(K_train)
    kernel_stats = compute_kernel_statistics(K_train)

    # 5. Train
    model, training_time, label_encoder = train_quantum_svm(
        K_train=K_train,
        y_train=y_train,
        C=svm_c,
        random_state=random_seed,
    )

    # 6. Predict
    y_pred, prediction_time = predict_quantum_svm(
        model=model,
        K_test=K_test,
        label_encoder=label_encoder,
    )

    # 7. Evaluate
    # y_test contains encoded labels; decode for metrics
    y_test_decoded = label_encoder.inverse_transform(y_test)
    metrics = compute_classification_metrics(
        y_true=y_test_decoded,
        y_pred=y_pred,
        training_time=training_time,
        prediction_time=prediction_time,
    )

    total_time = time.time() - total_start

    return {
        "experiment_type": "quantum_kernel",
        "dataset": {
            "name": dataset_name,
            "n_samples": n_samples,
            "n_train": prepared["n_train"],
            "n_test": prepared["n_test"],
            "n_features_original": n_features,
            "n_features_used": actual_features,
            "feature_names": feature_names[:actual_features],
            "classes": prepared["classes"],
        },
        "quantum_config": {
            "n_qubits": n_qubits,
            "circuit_depth": circuit_depth,
            "input_scaling": input_scaling,
            "feature_map_type": feature_map_type,
            "svm_c": svm_c,
        },
        "kernel_metadata": kernel_meta,
        "kernel_validation": validation,
        "kernel_statistics": kernel_stats,
        "kernel_matrix_train": K_train.tolist(),
        "metrics": metrics,
        "total_time": round(total_time, 4),
    }
