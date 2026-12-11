# Quantum Engine Documentation

## Mathematical Foundation

### Quantum Feature Map

A quantum feature map encodes classical data **x ∈ ℝⁿ** into a quantum state:

```
|φ(x)⟩ = U(x)|0⟩
```

where `U(x)` is a parameterised quantum circuit (the feature map), and `|0⟩` is the n-qubit ground state.

### Fidelity Quantum Kernel

The fidelity-based quantum kernel is defined as:

```
K(x, z) = |⟨φ(x)|φ(z)⟩|²
```

This equals the squared overlap (fidelity) between the two quantum states produced by the feature map. For the same data point: K(x, x) = 1.

### ZZFeatureMap

The default feature map `ZZFeatureMap` (Havlíček et al., 2019) encodes n features into n qubits using:

1. Hadamard gates applied to all qubits
2. Single-qubit Z-rotations: `P(2φ(x[i]))` for each qubit i
3. Two-qubit ZZ interactions: `P(2φ(x[i], x[j]))` for connected pairs

The default data encoding function is:
- For single indices: `φ(x) = x`
- For pairs: `φ(x, y) = (π - x)(π - y)`

### Input Scaling

Input scaling applies a scalar α to all features before encoding:

```
x → α·x
```

A larger α spreads the encoded angles further, potentially making kernel values more discriminative but also potentially causing concentration or instability. This is NOT the same as RBF gamma.

## Implementation

### Computation Pipeline

1. Build feature map via `get_feature_map(n_qubits, reps, feature_map_type, input_scaling)`
2. Instantiate `StatevectorSampler` (exact simulation)
3. Build `ComputeUncompute` fidelity estimator
4. Create `FidelityQuantumKernel`
5. Evaluate training kernel: `K_train = qkernel.evaluate(X_train)`
6. Evaluate test kernel: `K_test = qkernel.evaluate(X_test, X_train)`
7. Train SVC with `kernel="precomputed"` using K_train
8. Predict using K_test

### Kernel Validation

After computing each kernel matrix, we validate:
- **Symmetry**: max|K - K^T| < 1e-6
- **Diagonal**: diagonal values ≈ 1.0 (expected for fidelity kernel)
- **PSD**: all eigenvalues ≥ -1e-6

### Effective Rank

Effective rank is computed as:

```
eff_rank = exp(H(p))
```

where `H(p) = -Σᵢ pᵢ log(pᵢ)` is the Shannon entropy of the normalised eigenvalue distribution `pᵢ = λᵢ / Σλ`.

A higher effective rank indicates the kernel captures more independent dimensions of variation (Roy & Cover, 2007).

## Simulator

All computations use **Qiskit's StatevectorSampler**, which provides exact (noiseless) simulation of the quantum circuit. This is not execution on real quantum hardware. Runtimes scale exponentially with qubit count.

## References

- Havlíček et al. (2019). "Supervised learning with quantum-enhanced feature spaces." *Nature*, 567, 209-212.
- Schuld & Killoran (2019). "Quantum machine learning in feature Hilbert spaces." *PRL*, 122, 040504.
- Kübler et al. (2021). "The inductive bias of quantum kernels." *NeurIPS*.
- Roy & Cover (2007). "Effective dimension as an implicit regularizer in neural network models."
