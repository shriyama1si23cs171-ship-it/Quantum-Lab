"""
Quantum kernel concentration analysis experiment.

Investigates whether quantum kernel similarity values become increasingly
concentrated (kernel values converge to a constant) as qubit count or
circuit depth increases.

This is an EXPERIMENTAL HYPOTHESIS — the platform reports measured results
objectively without assuming concentration must or must not occur.
"""

import time
import numpy as np
import logging
from typing import Dict, Any, List

from app.services.dataset_service import load_dataset, prepare_data
from app.quantum_engine.kernel import (
    compute_quantum_kernel_matrix,
    compute_kernel_statistics,
    validate_kernel_matrix,
)
from app.quantum_engine.classifier import train_quantum_svm, predict_quantum_svm
from app.evaluation.metrics import compute_classification_metrics

logger = logging.getLogger(__name__)


def run_concentration_analysis(
    dataset_name: str,
    n_samples: int,
    noise: float,
    test_size: float,
    random_seed: int,
    qubit_counts: List[int],
    circuit_depths: List[int],
    input_scaling: float,
    feature_map_type: str,
    svm_c: float = 1.0,
) -> Dict[str, Any]:
    """
    Sweep over qubit counts and circuit depths to measure kernel concentration.

    For each (n_qubits, depth) combination:
    - Feature dimension = n_qubits (data is truncated/padded to match)
    - Compute quantum kernel matrix
    - Measure off-diagonal statistics (key concentration indicators)
    - Measure effective rank (high rank = more informative kernel)
    - Train and evaluate classifier
    """
    total_start = time.time()

    results_by_qubits = []
    results_by_depth = []

    # --- Sweep over qubit counts (fix depth = circuit_depths[0]) ---
    fixed_depth = circuit_depths[0]

    for n_qubits in qubit_counts:
        logger.info(f"Concentration analysis: n_qubits={n_qubits}, depth={fixed_depth}")
        try:
            X, y, feature_names = load_dataset(
                name=dataset_name,
                n_samples=min(n_samples, 40),  # Hard cap for fast simulation
                n_features=n_qubits,
                noise=noise,
                random_seed=random_seed,
            )

            prepared = prepare_data(
                X=X, y=y,
                test_size=test_size,
                random_seed=random_seed,
                target_n_features=n_qubits,
                scaling="standard",
            )

            K_train, K_test, kernel_meta = compute_quantum_kernel_matrix(
                X_train=prepared["X_train"],
                X_test=prepared["X_test"],
                n_qubits=n_qubits,
                circuit_depth=fixed_depth,
                input_scaling=input_scaling,
                feature_map_type=feature_map_type,
            )

            stats = compute_kernel_statistics(K_train)
            validation = validate_kernel_matrix(K_train)

            # Classifier performance
            model, train_t, le = train_quantum_svm(K_train, prepared["y_train"], C=svm_c, random_state=random_seed)
            y_pred, pred_t = predict_quantum_svm(model, K_test, le)
            y_true_dec = le.inverse_transform(prepared["y_test"])
            metrics = compute_classification_metrics(y_true_dec, y_pred, train_t, pred_t)

            results_by_qubits.append({
                "n_qubits": n_qubits,
                "circuit_depth": fixed_depth,
                "input_scaling": input_scaling,
                "kernel_statistics": stats,
                "kernel_validation": validation,
                "metrics": metrics,
                "kernel_matrix": K_train.tolist(),
                "status": "success",
            })

        except Exception as e:
            logger.error(f"Concentration analysis failed: n_qubits={n_qubits}: {e}")
            results_by_qubits.append({
                "n_qubits": n_qubits,
                "circuit_depth": fixed_depth,
                "status": "failed",
                "error": str(e),
            })

    # --- Sweep over circuit depths (fix n_qubits = qubit_counts[0]) ---
    fixed_qubits = qubit_counts[0]

    # Load data once for fixed qubit count
    X_base, y_base, feature_names_base = load_dataset(
        name=dataset_name,
        n_samples=min(n_samples, 40),  # Hard cap for fast simulation
        n_features=fixed_qubits,
        noise=noise,
        random_seed=random_seed,
    )
    prepared_base = prepare_data(
        X=X_base, y=y_base,
        test_size=test_size,
        random_seed=random_seed,
        target_n_features=fixed_qubits,
        scaling="standard",
    )

    for depth in circuit_depths:
        logger.info(f"Concentration analysis: n_qubits={fixed_qubits}, depth={depth}")
        try:
            K_train, K_test, kernel_meta = compute_quantum_kernel_matrix(
                X_train=prepared_base["X_train"],
                X_test=prepared_base["X_test"],
                n_qubits=fixed_qubits,
                circuit_depth=depth,
                input_scaling=input_scaling,
                feature_map_type=feature_map_type,
            )

            stats = compute_kernel_statistics(K_train)
            validation = validate_kernel_matrix(K_train)

            model, train_t, le = train_quantum_svm(K_train, prepared_base["y_train"], C=svm_c, random_state=random_seed)
            y_pred, pred_t = predict_quantum_svm(model, K_test, le)
            y_true_dec = le.inverse_transform(prepared_base["y_test"])
            metrics = compute_classification_metrics(y_true_dec, y_pred, train_t, pred_t)

            results_by_depth.append({
                "n_qubits": fixed_qubits,
                "circuit_depth": depth,
                "input_scaling": input_scaling,
                "kernel_statistics": stats,
                "kernel_validation": validation,
                "metrics": metrics,
                "kernel_matrix": K_train.tolist(),
                "status": "success",
            })

        except Exception as e:
            logger.error(f"Concentration analysis failed: depth={depth}: {e}")
            results_by_depth.append({
                "n_qubits": fixed_qubits,
                "circuit_depth": depth,
                "status": "failed",
                "error": str(e),
            })

    return {
        "experiment_type": "concentration_analysis",
        "dataset": {
            "name": dataset_name,
            "n_samples": n_samples,
        },
        "parameters": {
            "qubit_counts": qubit_counts,
            "circuit_depths": circuit_depths,
            "input_scaling": input_scaling,
            "feature_map_type": feature_map_type,
        },
        "results_by_qubits": results_by_qubits,
        "results_by_depth": results_by_depth,
        "total_time": round(time.time() - total_start, 4),
    }
