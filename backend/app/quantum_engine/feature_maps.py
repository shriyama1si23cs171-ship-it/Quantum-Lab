"""
Quantum feature map construction for Qiskit 2.x.

Input scaling is applied by pre-multiplying the data before encoding,
rather than via data_map_func (which receives ParameterExpressions in
Qiskit 2.x and cannot be evaluated as plain floats during circuit build).

The correct Qiskit 2.x approach:
  - Build the feature map with the standard (unscaled) mapping.
  - Pre-scale the data: X_scaled = alpha * X
  - Pass X_scaled into FidelityQuantumKernel.evaluate()

This is mathematically equivalent: K_alpha(x,z) = K(alpha*x, alpha*z).
"""

import numpy as np


def get_feature_map(
    n_qubits: int,
    reps: int = 2,
    feature_map_type: str = "ZZFeatureMap",
    input_scaling: float = 1.0,
):
    """
    Build a Qiskit feature map circuit.

    For Qiskit 2.x, input_scaling is applied externally (pre-scaling the data
    before passing to FidelityQuantumKernel). This function always returns a
    standard unscaled feature map; the kernel module handles data pre-scaling.

    Parameters
    ----------
    n_qubits : int
        Number of qubits = number of features after pre-scaling.
    reps : int
        Number of feature-map circuit repetitions.
    feature_map_type : str
        'ZZFeatureMap', 'ZFeatureMap', or 'PauliFeatureMap'.
    input_scaling : float
        Retained as a parameter for API compatibility; pre-scaling is handled
        in the kernel computation layer, not here.

    Returns
    -------
    Qiskit QuantumCircuit
        Feature map circuit with symbolic parameters.
    """
    from qiskit.circuit.library import ZZFeatureMap, ZFeatureMap, PauliFeatureMap

    if feature_map_type == "ZZFeatureMap":
        return ZZFeatureMap(feature_dimension=n_qubits, reps=reps)

    elif feature_map_type == "ZFeatureMap":
        return ZFeatureMap(feature_dimension=n_qubits, reps=reps)

    elif feature_map_type == "PauliFeatureMap":
        return PauliFeatureMap(feature_dimension=n_qubits, reps=reps, paulis=["Z", "ZZ"])

    else:
        raise ValueError(
            f"Unknown feature map type: '{feature_map_type}'. "
            f"Choose from: ZZFeatureMap, ZFeatureMap, PauliFeatureMap"
        )
