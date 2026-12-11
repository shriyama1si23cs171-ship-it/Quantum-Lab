"""
Quantum kernel computation using Qiskit FidelityQuantumKernel.

The fidelity-based quantum kernel is defined as:
    K(x, z) = |<phi(x)|phi(z)>|^2

where |phi(x)> = U(x)|0> is the quantum state produced by feature map U(x).

We use the statevector simulator for exact (noiseless) computation.
"""

import time
import numpy as np
from typing import Tuple, Optional
import logging

logger = logging.getLogger(__name__)


def compute_quantum_kernel_matrix(
    X_train: np.ndarray,
    X_test: Optional[np.ndarray] = None,
    n_qubits: int = 2,
    circuit_depth: int = 2,
    input_scaling: float = 1.0,
    feature_map_type: str = "ZZFeatureMap",
) -> Tuple[np.ndarray, Optional[np.ndarray], dict]:
    """
    Compute quantum kernel matrices using FidelityQuantumKernel.

    Parameters
    ----------
    X_train : ndarray of shape (n_train, n_features)
        Training feature matrix. n_features must equal n_qubits.
    X_test : ndarray of shape (n_test, n_features), optional
        Test feature matrix. If provided, also compute K(X_test, X_train).
    n_qubits : int
        Number of qubits. Determines the feature dimension.
    circuit_depth : int
        Number of feature map repetitions (reps).
    input_scaling : float
        Input scaling parameter alpha. Features are scaled before encoding.
    feature_map_type : str
        Feature map class name.

    Returns
    -------
    K_train : ndarray of shape (n_train, n_train)
        Training kernel matrix K(X_train, X_train).
    K_test : ndarray of shape (n_test, n_train) or None
        Test-to-train kernel matrix K(X_test, X_train).
    metadata : dict
        Computation metadata including timing, circuit info.
    """
    from qiskit.primitives import StatevectorSampler
    from qiskit_machine_learning.kernels import FidelityQuantumKernel
    from qiskit_algorithms.state_fidelities import ComputeUncompute
    from app.quantum_engine.feature_maps import get_feature_map

    # Validate dimensions
    n_features = X_train.shape[1]
    if n_features != n_qubits:
        raise ValueError(
            f"Feature dimension ({n_features}) must equal n_qubits ({n_qubits}). "
            f"Reduce dataset features or increase n_qubits."
        )

    # Build feature map (standard, unscaled circuit)
    feature_map = get_feature_map(
        n_qubits=n_qubits,
        reps=circuit_depth,
        feature_map_type=feature_map_type,
        input_scaling=1.0,  # scaling applied to data, not circuit
    )

    # Pre-scale data: K_alpha(x,z) = K(alpha*x, alpha*z)
    # This is the correct Qiskit 2.x approach. data_map_func receives
    # ParameterExpression objects during circuit construction in Qiskit 2.x,
    # so runtime scaling must be done on the data, not in the mapping function.
    X_train_scaled = input_scaling * X_train
    X_test_scaled = (input_scaling * X_test) if X_test is not None else None

    # Build fidelity estimator on statevector simulator
    sampler = StatevectorSampler()
    fidelity = ComputeUncompute(sampler=sampler)
    qkernel = FidelityQuantumKernel(fidelity=fidelity, feature_map=feature_map)

    start = time.time()

    # Training kernel matrix
    K_train = qkernel.evaluate(X_train_scaled)
    train_kernel_time = time.time() - start

    K_test = None
    test_kernel_time = 0.0
    if X_test_scaled is not None:
        t0 = time.time()
        K_test = qkernel.evaluate(X_test_scaled, X_train_scaled)
        test_kernel_time = time.time() - t0

    metadata = {
        "n_qubits": n_qubits,
        "circuit_depth": circuit_depth,
        "input_scaling": input_scaling,
        "feature_map_type": feature_map_type,
        "n_train": X_train.shape[0],
        "n_test": X_test.shape[0] if X_test is not None else 0,
        "train_kernel_time": round(train_kernel_time, 4),
        "test_kernel_time": round(test_kernel_time, 4),
        "total_kernel_time": round(train_kernel_time + test_kernel_time, 4),
        "feature_map_num_qubits": feature_map.num_qubits,
        "feature_map_num_parameters": feature_map.num_parameters,
        "simulator": "StatevectorSampler (exact, noiseless)",
    }

    return K_train, K_test, metadata


def validate_kernel_matrix(K: np.ndarray) -> dict:
    """
    Validate kernel matrix properties.

    Returns a dict with:
    - is_symmetric: bool
    - diagonal_near_one: bool (diagonal values close to 1.0 for fidelity kernel)
    - is_psd: bool (positive semidefinite check)
    - min_eigenvalue: float
    - condition_number: float
    """
    n = K.shape[0]

    symmetry_error = float(np.max(np.abs(K - K.T)))
    is_symmetric = symmetry_error < 1e-6

    diag_values = np.diag(K)
    diagonal_near_one = bool(np.allclose(diag_values, 1.0, atol=1e-4))

    # PSD check via eigenvalues
    try:
        eigenvalues = np.linalg.eigvalsh(K)
        min_eigenvalue = float(eigenvalues.min())
        is_psd = bool(min_eigenvalue >= -1e-6)
        max_eigenvalue = float(eigenvalues.max())
        condition_number = float(max_eigenvalue / max(abs(min_eigenvalue), 1e-10))
    except np.linalg.LinAlgError:
        eigenvalues = np.array([0.0])
        min_eigenvalue = 0.0
        is_psd = False
        condition_number = float("inf")

    return {
        "is_symmetric": is_symmetric,
        "symmetry_error": symmetry_error,
        "diagonal_near_one": diagonal_near_one,
        "diagonal_mean": float(np.mean(diag_values)),
        "is_psd": is_psd,
        "min_eigenvalue": min_eigenvalue,
        "condition_number": condition_number,
        "shape": list(K.shape),
    }


def compute_kernel_statistics(K: np.ndarray) -> dict:
    """
    Compute descriptive statistics of a kernel matrix.

    For concentration analysis the most informative statistics
    are computed on the off-diagonal elements, since diagonal
    elements of a fidelity kernel are identically 1.
    """
    n = K.shape[0]

    # Off-diagonal mask
    mask = ~np.eye(n, dtype=bool)
    off_diag = K[mask]

    # Eigenvalue decomposition
    try:
        eigenvalues = np.linalg.eigvalsh(K)
        eigenvalues = np.sort(eigenvalues)[::-1]  # descending
    except Exception:
        eigenvalues = np.array([])

    # Effective rank: Shannon entropy of normalized eigenvalue spectrum
    # Reference: Roy & Cover (2007) "Effective Dimension as an Implicit
    # Regularizer in Neural Network Models"
    # eff_rank = exp( H(p) ) where p_i = lambda_i / sum(lambda)
    effective_rank = None
    if len(eigenvalues) > 0:
        pos_eigs = eigenvalues[eigenvalues > 0]
        if len(pos_eigs) > 0:
            p = pos_eigs / pos_eigs.sum()
            entropy = -np.sum(p * np.log(p + 1e-12))
            effective_rank = float(np.exp(entropy))

    return {
        # Full matrix statistics
        "matrix_mean": float(np.mean(K)),
        "matrix_std": float(np.std(K)),
        # Off-diagonal statistics (key for concentration analysis)
        "off_diag_mean": float(np.mean(off_diag)) if len(off_diag) > 0 else 0.0,
        "off_diag_variance": float(np.var(off_diag)) if len(off_diag) > 0 else 0.0,
        "off_diag_std": float(np.std(off_diag)) if len(off_diag) > 0 else 0.0,
        "off_diag_min": float(np.min(off_diag)) if len(off_diag) > 0 else 0.0,
        "off_diag_max": float(np.max(off_diag)) if len(off_diag) > 0 else 0.0,
        # Eigenvalue statistics
        "eigenvalues": eigenvalues.tolist() if len(eigenvalues) > 0 else [],
        "max_eigenvalue": float(eigenvalues[0]) if len(eigenvalues) > 0 else 0.0,
        "min_eigenvalue": float(eigenvalues[-1]) if len(eigenvalues) > 0 else 0.0,
        "effective_rank": effective_rank,
        "n_positive_eigenvalues": int(np.sum(eigenvalues > 0)) if len(eigenvalues) > 0 else 0,
    }
