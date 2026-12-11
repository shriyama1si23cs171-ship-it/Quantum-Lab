# Concentration Analysis

## Objective

Measure whether quantum kernel similarity values become increasingly
concentrated (converge to a constant) as the quantum circuit grows.

## The Concentration Phenomenon

A quantum kernel K(x,z) is called *exponentially concentrated* if:

```
Var_{x,z}[K(x,z)] → 0  as  n → ∞
```

where n is the number of qubits. In practice this means all off-diagonal
entries of the kernel matrix become approximately equal, rendering the
kernel indistinguishable from a constant function. An SVM trained on a
concentrated kernel learns a nearly-trivial classifier.

Thanasilp et al. (2022) show that exponential concentration can arise from
high-dimensional Hilbert spaces, global measurements, and input-independent
circuits. This platform investigates whether these effects are observable
at the small qubit counts accessible to statevector simulation.

**Important**: Concentration is a hypothesis under investigation. The platform
reports measured off-diagonal variance and effective rank without assuming
the outcome.

## Measured Statistics

### Off-Diagonal Variance

```
σ²_off = Var_{i≠j}[K(x_i, x_j)]
```

This is the primary concentration indicator. A value near zero suggests
all pairs produce similar kernel outputs, regardless of their actual
similarity.

### Effective Rank

```
eff_rank = exp(H(p))

where p_i = λ_i / Σ_k λ_k  (normalised eigenvalues)
      H(p) = -Σ_i p_i log(p_i)  (Shannon entropy)
```

Reference: Roy & Cover (2007). An effective rank of 1 means the kernel
matrix is effectively rank-1 — it encodes a single direction of variation.
A higher effective rank means the kernel captures more independent structure.

### Condition Number

```
κ = λ_max / max(|λ_min|, ε)
```

A very large condition number indicates numerical near-singularity — the
kernel matrix is close to degenerate.

## Experimental Design

### Qubit Sweep (fixed depth)

For qubit counts [2, 3, 4, ...]:
- Dataset features are set to n_qubits (truncated or padded)
- The same input scaling α is used throughout
- Off-diagonal variance and effective rank are measured

### Depth Sweep (fixed qubits)

For depths [1, 2, 3, ...]:
- Same dataset, same n_qubits (= first value in qubit sweep)
- Off-diagonal variance and effective rank are measured

## Interpreting Results

| Off-diag Variance | Effective Rank | Interpretation |
|-------------------|----------------|----------------|
| High | High | Discriminative kernel — good for classification |
| Low | Low | Concentrated kernel — poor discriminative power |
| High | Low | Varied values but low-rank structure |
| Low | High | Unusual; may indicate numerical artifacts |

## Limitations

- Statevector simulation is limited to ~8 qubits practically.
- Concentration effects described theoretically at exponentially large
  n may not be visible at n=2–6.
- Results depend heavily on the dataset and input scaling value.

## References

- Thanasilp et al. (2022). "Exponential concentration and untrainability
  in quantum kernel methods." *arXiv:2208.11060*.
- Kübler et al. (2021). "The inductive bias of quantum kernels." *NeurIPS 34*.
- Roy & Cover (2007). "Effective dimension as an implicit regularizer."
