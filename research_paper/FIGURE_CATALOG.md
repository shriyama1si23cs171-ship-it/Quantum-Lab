# FIGURE CATALOG
# Quantum Kernels: When Do They Stop Being Useful?
# ===================================================

## STATUS LEGEND
# [EXISTS] — Figure data exists in DB, renderable from stored JSON
# [MISSING] — Figure needs to be generated
# [UI_ONLY] — Figure visible in React frontend, not saved as file

---

## FIGURES AVAILABLE IN REACT FRONTEND (UI_ONLY)

### F1: Kernel Matrix Heatmap
- **Status**: [UI_ONLY] — Rendered in browser from results_json.kernel_matrix_train
- **Source data**: Experiment 50 kernel_matrix_train (24×24 matrix, stored in DB)
- **Dataset**: Two Moons, n=30, 2 qubits, depth=1, α=1.0
- **Description**: Color-encoded heatmap of K[i,j] values. Range 0–1.
  Diagonal ≈ 1.007 (slight overshoot from StatevectorSampler).
  Off-diagonal values scattered 0–0.993.
- **Observation**: Non-uniform pattern, no concentration visible.
  High similarity between nearby data points.
- **For paper**: REGENERATE as publication-quality PNG

### F2: Bandwidth Analysis — Accuracy vs α
- **Status**: [UI_ONLY] — Recharts LineChart in BandwidthAnalysis.tsx
- **Source data**: Experiment 51, quantum_results array, 3 alpha values
- **Dataset**: Two Moons, n=30, 2 qubits, depth=1
- **X-axis**: Input scaling α ∈ {0.5, 1.0, 2.0}
- **Y-axis**: Classification accuracy (%)
- **Data points**: (0.5, 66.7%), (1.0, 66.7%), (2.0, 66.7%)
- **Reference line**: RBF SVM = 83.3%
- **Observation**: Constant accuracy across α values at this scale
- **For paper**: REGENERATE with more α values

### F3: Bandwidth Analysis — Off-Diagonal Variance vs α
- **Status**: [UI_ONLY]
- **Source data**: Experiment 51, kernel_statistics.off_diag_variance
- **Data points**: (0.5, 0.0499), (1.0, 0.0549), (2.0, 0.0477)
- **Observation**: Variance remains in narrow range 0.047–0.055; no dramatic change

### F4: Bandwidth Analysis — F1 Score vs α
- **Status**: [UI_ONLY]
- **Data points**: (0.5, 0.750), (1.0, 0.667), (2.0, 0.750)

### F5: Bandwidth Analysis — Effective Rank vs α
- **Status**: [UI_ONLY]
- **Data points**: (0.5, 8.766), (1.0, 8.756), (2.0, 9.066)
- **Observation**: Effective rank very stable; no concentration trend

### F6: Concentration — Off-Diagonal Variance vs Qubit Count
- **Status**: [UI_ONLY] — BarChart in ConcentrationAnalysis.tsx
- **Source data**: Experiment 38 results_by_qubits; Experiment 5 results_by_qubits
- **2-qubit verified data**: variance = 0.0462–0.0545
- **3,4-qubit data**: stored in DB, partially extracted

### F7: Concentration — Effective Rank vs Qubit Count
- **Status**: [UI_ONLY]
- **2-qubit verified**: eff_rank = 8.76–10.68

### F8: Model Comparison — Grouped Bar Chart
- **Status**: [UI_ONLY] — BarChart in ModelComparison.tsx
- **Description**: Accuracy and F1 for all completed experiments

### F9: Confusion Matrices
- **Status**: [UI_ONLY] — Table in ClassicalBaselines.tsx and QuantumKernel.tsx
- **Quantum (Exp 50, 2q d1 α=1.0)**: [[3,0],[1,2]] — 5/6 correct
- **Quantum (Exp 3, 2q d1 α=1.0)**: [[2,2],[1,3]] — 5/8 correct
- **Quantum (Exp 51, α=1.0)**: [[2,1],[1,2]] — 4/6 correct
- **RBF SVM (Exp 1, n=80)**: [[8,0],[0,8]] — 16/16 correct

---

## FIGURES REQUIRED FOR IEEE PAPER (MISSING)

### MF1: Kernel Matrix Heatmap Grid (3 panels)
- Three kernel matrices side by side: α=0.5, α=1.0, α=2.0
- Source: Experiment 51 results_json (kernel matrices available in DB)
- Generation: Extract from API, plot with matplotlib

### MF2: Bandwidth Analysis — Comprehensive Chart (4-panel)
- Panel A: Accuracy vs α (quantum + classical reference)
- Panel B: Off-diagonal variance vs α
- Panel C: Effective rank vs α
- Panel D: F1-score vs α
- Source: Experiment 51 data; ideally also run full 7-value sweep

### MF3: Eigenvalue Spectrum
- Sorted eigenvalues for 2-qubit kernel matrix
- Source: kernel_statistics.eigenvalues from any quantum experiment
- Exp 50 eigenvalues: [6.779, 3.808, 3.027, 2.557, 2.277, 1.481, 1.238, 0.990, 0.701, 0.570, ...]

### MF4: Concentration Analysis Multi-Panel
- Panel A: Off-diagonal variance vs n_qubits
- Panel B: Effective rank vs n_qubits
- Panel C: Accuracy vs n_qubits
- Source: Experiment 38 (needs full extraction from results_json)

### MF5: Classical vs Quantum Performance Radar
- Radar chart: accuracy, precision, recall, F1
- 4 models: Quantum (α=0.5), Quantum (α=1.0), Linear SVM, RBF SVM

### MF6: Training Time Comparison (Log Scale)
- Quantum kernel time vs Classical training time
- Shows 1000-10000× overhead of quantum simulation

---

## GENERATION INSTRUCTIONS FOR MISSING FIGURES

All figures can be generated from stored DB data using Python:

```python
import matplotlib
import matplotlib.pyplot as plt
import numpy as np
import requests

# Get experiment data
resp = requests.get("http://127.0.0.1:8000/api/experiments/51/results")
data = resp.json()

# Example: Bandwidth accuracy chart
alphas = [r["input_scaling"] for r in data["quantum_results"] if r["status"]=="success"]
accuracies = [r["metrics"]["accuracy"]*100 for r in data["quantum_results"] if r["status"]=="success"]
variances = [r["kernel_statistics"]["off_diag_variance"] for r in data["quantum_results"] if r["status"]=="success"]
eff_ranks = [r["kernel_statistics"]["effective_rank"] for r in data["quantum_results"] if r["status"]=="success"]

fig, axes = plt.subplots(1, 3, figsize=(14, 4))
axes[0].plot(alphas, accuracies, 'o-', color='#8B7CFF', linewidth=2, markersize=8)
axes[0].axhline(83.33, color='#42C99A', linestyle='--', label='RBF SVM')
# ... etc
```

Figures should be saved to: research_paper/figures/
