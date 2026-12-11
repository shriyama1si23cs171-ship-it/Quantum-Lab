"""
Bandwidth and input-scaling analysis experiment.

Sweeps input scaling values and measures how quantum kernel statistics
and model performance change with the encoding bandwidth.

IMPORTANT:
- Quantum input_scaling (alpha) is NOT the same as RBF gamma.
- Input scaling changes the angle range encoded into the quantum circuit.
- RBF gamma controls the width of the Gaussian kernel.
These are fundamentally different parameters.
"""

import time
import numpy as np
import logging
from typing import Dict, Any, List, Optional

from app.services.dataset_service import load_dataset, prepare_data
from app.quantum_engine.kernel import (
    compute_quantum_kernel_matrix,
    compute_kernel_statistics,
    validate_kernel_matrix,
)
from app.quantum_engine.classifier import train_quantum_svm, predict_quantum_svm
from app.classical_engine.models import train_rbf_svm, predict_model
from app.evaluation.metrics import compute_classification_metrics

logger = logging.getLogger(__name__)


def run_bandwidth_analysis(
    dataset_name: str,
    n_samples: int,
    n_features: int,
    noise: float,
    test_size: float,
    random_seed: int,
    n_qubits: int,
    circuit_depth: int,
    feature_map_type: str,
    scaling_values: List[float],
    include_classical: bool = True,
    svm_c: float = 1.0,
) -> Dict[str, Any]:
    """
    Run bandwidth sweep experiment.

    For each input_scaling value:
    1. Compute quantum kernel matrix
    2. Train quantum SVM
    3. Evaluate performance
    4. Record kernel statistics

    Also optionally runs RBF SVM comparison on the same splits.
    """
    total_start = time.time()

    # Load and prepare data once — same splits for all scaling values
    X, y, feature_names = load_dataset(
        name=dataset_name,
        n_samples=min(n_samples, 40),  # Hard cap for fast simulation
        n_features=n_features,
        noise=noise,
        random_seed=random_seed,
    )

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
    label_encoder = prepared["label_encoder"]

    quantum_results = []

    for alpha in scaling_values:
        logger.info(f"Bandwidth sweep: alpha={alpha}")
        try:
            K_train, K_test, kernel_meta = compute_quantum_kernel_matrix(
                X_train=X_train,
                X_test=X_test,
                n_qubits=n_qubits,
                circuit_depth=circuit_depth,
                input_scaling=alpha,
                feature_map_type=feature_map_type,
            )

            kernel_stats = compute_kernel_statistics(K_train)
            validation = validate_kernel_matrix(K_train)

            model, training_time, le_model = train_quantum_svm(
                K_train=K_train,
                y_train=y_train,
                C=svm_c,
                random_state=random_seed,
            )

            y_pred, prediction_time = predict_quantum_svm(
                model=model,
                K_test=K_test,
                label_encoder=le_model,
            )

            y_test_decoded = le_model.inverse_transform(y_test)
            metrics = compute_classification_metrics(
                y_true=y_test_decoded,
                y_pred=y_pred,
                training_time=training_time,
                prediction_time=prediction_time,
            )

            quantum_results.append({
                "input_scaling": alpha,
                "metrics": metrics,
                "kernel_statistics": kernel_stats,
                "kernel_validation": validation,
                "kernel_time": kernel_meta["total_kernel_time"],
                "status": "success",
            })

        except Exception as e:
            logger.error(f"Bandwidth experiment failed for alpha={alpha}: {e}")
            quantum_results.append({
                "input_scaling": alpha,
                "status": "failed",
                "error": str(e),
            })

    # Classical RBF comparison (single run on same data split)
    classical_result = None
    if include_classical:
        try:
            model_rbf, train_t, config = train_rbf_svm(
                X_train, y_train, random_state=random_seed
            )
            y_pred_rbf, pred_t = predict_model(model_rbf, X_test)

            y_test_decoded = label_encoder.inverse_transform(y_test)
            y_pred_rbf_decoded = label_encoder.inverse_transform(y_pred_rbf)

            metrics_rbf = compute_classification_metrics(
                y_true=y_test_decoded,
                y_pred=y_pred_rbf_decoded,
                training_time=train_t,
                prediction_time=pred_t,
            )
            classical_result = {
                "model": "RBF SVM",
                "config": config,
                "metrics": metrics_rbf,
                "status": "success",
            }
        except Exception as e:
            classical_result = {"status": "failed", "error": str(e)}

    return {
        "experiment_type": "bandwidth_analysis",
        "dataset": {
            "name": dataset_name,
            "n_samples": n_samples,
            "n_train": prepared["n_train"],
            "n_test": prepared["n_test"],
            "n_features_used": X_train.shape[1],
            "classes": prepared["classes"],
        },
        "quantum_config": {
            "n_qubits": n_qubits,
            "circuit_depth": circuit_depth,
            "feature_map_type": feature_map_type,
            "svm_c": svm_c,
        },
        "scaling_values": scaling_values,
        "quantum_results": quantum_results,
        "classical_result": classical_result,
        "total_time": round(time.time() - total_start, 4),
    }
