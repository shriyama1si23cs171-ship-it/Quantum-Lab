# Model Comparison

## Available Models

| Model | Type | Kernel | Hyperparameters |
|-------|------|--------|-----------------|
| Quantum Kernel SVM | Quantum | Fidelity K(x,z)=|⟨φ(x)|φ(z)⟩|² | n_qubits, depth, α |
| Linear SVM | Classical | Linear | C (CV-tuned) |
| RBF SVM | Classical | Gaussian exp(-γ‖x-z‖²) | C, γ (CV-tuned) |

## Comparison Metrics

All models are evaluated on the same held-out test set:

- **Accuracy**: Overall fraction of correct predictions
- **Precision**: TP / (TP + FP) — correctness of positive predictions
- **Recall**: TP / (TP + FN) — coverage of actual positives
- **F1 Score**: Harmonic mean of precision and recall
- **Training time**: Wall-clock seconds for model fitting
- **Prediction time**: Wall-clock seconds for test-set inference

Additionally, for quantum kernels:
- **Kernel variance**: Off-diagonal variance (concentration indicator)
- **Effective rank**: Dimensionality of the kernel-induced feature space

## Visualisations

### Grouped Bar Chart
Side-by-side accuracy and F1 for all selected experiments.

### Radar Chart
Multi-metric comparison (accuracy, F1, precision, recall) for up to 4
experiments simultaneously.

### Training Time Chart
Wall-clock training times; demonstrates quantum simulation overhead.

### Full Comparison Table
All metrics in one sortable table with model type, dataset, and
configuration columns.

## Interpreting Results

### What "quantum kernel wins" means
If the quantum kernel SVM achieves higher test accuracy on a specific
dataset with specific settings, this means:
- The quantum feature map produces a kernel that separates this data better
  than the tested classical kernels with the tuned hyperparameters
- It does **not** prove quantum advantage

### What "quantum advantage" requires
Quantum advantage in a rigorous sense requires:
1. A theoretical argument that the classification problem is hard for all
   efficient classical algorithms
2. Evidence that the quantum algorithm solves it efficiently
3. The comparison to be fair (identical conditions, optimally tuned
   classical baselines)

Classification accuracy on small datasets with 2–6 qubits does not
constitute evidence of quantum advantage.

### Practical considerations
Quantum kernel computation (even simulated) is orders of magnitude
slower than classical SVM training for the same dataset size. Any
quantum approach for practical advantage must justify this overhead.
