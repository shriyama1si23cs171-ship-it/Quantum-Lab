# Bandwidth and Input Scaling Analysis

## Objective

Investigate how the input scaling parameter α affects quantum kernel
similarity structure and downstream classification performance.

## Mathematical Background

The ZZFeatureMap encodes n-dimensional data x into an n-qubit state:

```
|φ(x)⟩ = U_ZZ(x)|0⟩^⊗n
```

With input scaling α, the encoded data becomes α·x:

```
K_α(x, z) = |⟨φ(α·x)|φ(α·z)⟩|²
```

A small α compresses the encoded angles toward zero — the quantum circuit
operates in a regime where all states are close to |0⟩^⊗n, making kernel
values uniformly high (∼1). This is a form of artificial concentration.

A large α spreads the encoded angles across the full Bloch sphere range,
potentially creating more varied — but also more erratic — kernel values.

There is no universal "optimal" α; it depends on the data distribution and
the number of qubits.

## Implementation

```python
# Pre-scale before encoding (Qiskit 2.x compatible)
X_scaled = alpha * X_standardised
K_train = qkernel.evaluate(X_scaled)
```

## Experimental Variables

| Variable | Range | Note |
|----------|-------|------|
| α (input_scaling) | [0.1, 0.25, 0.5, 1.0, 1.5, 2.0, 3.0] | Configurable |
| n_qubits | 1–6 | Fixed per sweep |
| circuit_depth | 1–5 | Fixed per sweep |
| dataset | any supported | Fixed per sweep |

## Measured Quantities per α

- Accuracy, Precision, Recall, F1 score
- Off-diagonal kernel mean and variance
- Kernel effective rank
- Training and prediction time
- Classical RBF SVM performance (single comparison point)

## Expected Patterns (Hypotheses — Not Assumptions)

Small α:
- Off-diagonal values trend toward 1 (all states similar)
- Low effective rank (kernel nearly rank-1)
- Poor classification accuracy

Large α:
- Off-diagonal values become more varied
- Potential for good discrimination if structure is captured
- Risk of overfitting or erratic kernel at extreme values

α ≈ 1 (default):
- Moderate discrimination, often stable performance

## Classical Comparison

The RBF SVM is tuned independently on the same training data with 5-fold CV.
Its gamma parameter is **not** related to α — they control entirely different
mathematical objects:

| Parameter | Model | Controls |
|-----------|-------|----------|
| α | Quantum kernel | Encoded angle range |
| γ (gamma) | RBF SVM | Gaussian width σ = 1/√(2γ) |

Comparing their values directly is meaningless. Only final prediction
performance on identical test sets is comparable.
