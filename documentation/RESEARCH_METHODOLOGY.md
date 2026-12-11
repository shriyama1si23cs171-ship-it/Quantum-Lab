# Research Methodology

## Experimental Protocol

All experiments follow a fixed protocol to ensure reproducibility and fairness.

### Data Pipeline

```
Raw Dataset
    → Feature Selection (n_features = n_qubits for quantum)
    → Stratified Train/Test Split (default 80/20)
    → StandardScaler fit on TRAINING DATA ONLY
    → X_train_scaled, X_test_scaled
```

**Data leakage prevention**: The `StandardScaler` is fitted exclusively on
`X_train`. The same scaler is then applied to `X_test` using `transform()`
(not `fit_transform()`). This matches real deployment conditions.

### Quantum Kernel Computation

```
X_train_scaled
    → Pre-scale by α: X_q = α · X_train_scaled
    → ZZFeatureMap(n_qubits, reps=circuit_depth)
    → FidelityQuantumKernel (StatevectorSampler)
    → K_train[i,j] = |⟨φ(X_q[i])|φ(X_q[j])⟩|²
    → K_test[i,j] = |⟨φ(X_q_test[i])|φ(X_q_train[j])⟩|²
```

**Input scaling note**: Pre-scaling `X → α·X` is mathematically equivalent
to `K_α(x,z) = K(αx, αz)`. It is implemented as data pre-processing because
Qiskit 2.x evaluates `data_map_func` with symbolic `ParameterExpression`
objects during circuit construction, not at evaluation time.

### Classical Baseline Tuning

```
X_train_scaled
    → 5-fold cross-validation on TRAINING FOLDS ONLY
    → Grid search: C ∈ {0.01, 0.1, 1, 10, 100}
                   gamma ∈ {scale, auto, 0.01, 0.1, 1.0} (RBF only)
    → Best (C, gamma) selected by mean CV accuracy
    → Final model retrained on all X_train_scaled
```

Test data is **never** used for hyperparameter selection.

### Evaluation Metrics

For binary classification: `average="binary"`  
For multiclass: `average="macro"`

| Metric | Formula |
|--------|---------|
| Accuracy | (TP + TN) / N |
| Precision | TP / (TP + FP) |
| Recall | TP / (TP + FN) |
| F1 | 2 · (Precision · Recall) / (Precision + Recall) |

### Kernel Statistics

For each kernel matrix K ∈ ℝ^{n×n}:

| Statistic | Description |
|-----------|-------------|
| Off-diagonal mean | Mean of K[i,j] for i≠j |
| Off-diagonal variance | Var of K[i,j] for i≠j — key concentration indicator |
| Effective rank | exp(H(λ)) where H is Shannon entropy of normalised eigenspectrum |
| Condition number | λ_max / λ_min |

**Effective rank** (Roy & Cover, 2007): A kernel matrix with effective rank
close to 1 has near-constant off-diagonal values — it is poorly discriminative.
A higher effective rank indicates the kernel captures more independent
directions of variation.

## Concentration Hypothesis

Kernel concentration is the phenomenon where, as the quantum circuit grows
(more qubits or deeper circuits), all kernel values K(x,z) converge to a
single constant regardless of the input data.

A concentrated kernel cannot distinguish between data points, making it
useless for classification. This platform measures whether concentration
occurs under the tested configurations. It does **not** assert that
concentration must occur.

## Comparison Fairness Criteria

For a valid quantum vs. classical comparison:
1. Identical dataset and train/test split
2. Identical preprocessing (same scaler fitted on same training data)
3. Independently tuned hyperparameters (no shared tuning)
4. Same evaluation metrics on the same test set
5. No test-data feedback into model selection

This platform enforces all five criteria.

## Reproducibility

All experiments record `random_seed`. Setting the same seed on the same
dataset with the same configuration produces identical results.

## References

- Havlíček et al. (2019). "Supervised learning with quantum-enhanced feature spaces." *Nature* 567, 209–212.
- Kübler et al. (2021). "The inductive bias of quantum kernels." *NeurIPS 34*.
- Schuld & Killoran (2019). "Quantum machine learning in feature Hilbert spaces." *PRL* 122, 040504.
- Roy & Cover (2007). "Effective dimension as an implicit regularizer in neural network models." *ICASSP*.
- Thanasilp et al. (2022). "Exponential concentration and untrainability in quantum kernel methods." *arXiv:2208.11060*.
