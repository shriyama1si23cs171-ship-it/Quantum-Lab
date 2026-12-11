# MISSING DATA AND RECOMMENDED ADDITIONAL EXPERIMENTS
# Quantum Kernels: When Do They Stop Being Useful?
# ===================================================

## SECTION 1: MISSING EXPERIMENTAL DATA

---

### M1: 3-Qubit and 4-Qubit Full Concentration Results
**What is missing**: Off-diagonal variance, effective rank, and accuracy
for n_qubits ∈ {3, 4} from Experiment 38.
**Why it matters**: These are essential to establish or refute the
concentration trend across qubit counts. Without them, the paper
can only report 2-qubit results.
**Where it is**: Stored in Experiment 38 results_json (DB).
The JSON is too large for the API to return in one call. Data exists.
**How to get it**:
```python
import requests, json
r = requests.get("http://127.0.0.1:8000/api/experiments/38/results")
data = r.json()
for result in data["results_by_qubits"]:
    print(result["n_qubits"], result["kernel_statistics"]["off_diag_variance"],
          result["kernel_statistics"]["effective_rank"])
```
**Essential or optional**: ESSENTIAL for the paper.
**Module**: Already implemented and run. Just needs data extraction.

---

### M2: Confidence Intervals (Multiple Random Seeds)
**What is missing**: Each experiment was run only once (seed=42 always).
No repeated trials, no standard deviation of accuracy.
**Why it matters**: With n_test=6, accuracy from a single trial has
standard error ≈ √(p(1-p)/n) ≈ 0.19 at p=0.67 (n=6). Results are
not statistically distinguishable.
**How to get it**: Re-run each quantum configuration with seeds {42, 7, 123, 456, 789}
and report mean ± std accuracy.
**Essential or optional**: ESSENTIAL for scientific credibility.
**Module**: `run_quantum_kernel_experiment()` with varied random_seed.

---

### M3: Larger Sample Size Experiments
**What is missing**: Current quantum experiments cap at n=40 (24 train, 8 test).
This gives 8 test samples for a 2-class problem — only 8-bit resolution on accuracy.
**Why it matters**: 1 wrong prediction = 12.5% error. Results cannot distinguish
65% from 75% accuracy meaningfully.
**How to get it**: Increase sample cap or run with n=200 (accepting slower runtime).
At 2 qubits: n=200 → 160 train samples → 160×160 kernel matrix ≈ 25,600 evaluations.
Estimated time: ~15 minutes.
**Essential or optional**: HIGHLY RECOMMENDED.
**Module**: Remove `min(n_samples, 40)` cap in quantum_experiment.py.

---

### M4: Full 7-Point Bandwidth Sweep
**What is missing**: Full sweep across α ∈ {0.1, 0.25, 0.5, 1.0, 1.5, 2.0, 3.0}.
Currently only 3 points (0.5, 1.0, 2.0) are recorded with the fixed code.
**Why it matters**: 3 data points show no trend. 7 points may reveal a U-shaped
curve or optimal α range.
**How to get it**: Run bandwidth analysis with scaling_values=[0.1, 0.25, 0.5, 1.0, 1.5, 2.0, 3.0].
**Essential or optional**: RECOMMENDED. More data points = more convincing analysis.
**Module**: `run_bandwidth_analysis()` — already implemented.

---

### M5: CV-Tuned Quantum SVM
**What is missing**: Quantum SVM always uses C=1.0 (fixed). Classical SVM
uses 5-fold CV to find best C. This is an unfair comparison.
**Why it matters**: If C=10 improves quantum accuracy, the current comparison
is misleading.
**How to get it**: Add cross_val_score loop for quantum SVM over C ∈ {0.1, 1.0, 10.0}
using the precomputed training kernel.
**Essential or optional**: ESSENTIAL for fair comparison claim.
**Module**: Modify `run_quantum_kernel_experiment()` or `train_quantum_svm()`.

---

### M6: Circles Dataset Experiments
**What is missing**: No experiments were run on the Circles dataset.
**Why it matters**: Two different nonlinear synthetic problems give stronger evidence.
**How to get it**: Repeat all quantum + classical experiments with dataset="circles".
**Essential or optional**: OPTIONAL but strengthens generalization.

---

### M7: Publication-Quality Figures
**What is missing**: All research figures. No .png or .pdf files saved.
**Why it matters**: IEEE paper requires embedded figures.
**How to get it**: Python matplotlib/seaborn script using data from DB API.
**Essential or optional**: ESSENTIAL.
**Module**: Write a figure generation script using stored experiment data.

---

### M8: Hardware Specifications
**What is missing**: CPU model, RAM, OS version are not recorded.
**Why it matters**: Required for reproducibility section in IEEE paper.
**How to get it**: `import platform; platform.processor()` or Task Manager.
**Essential or optional**: REQUIRED for IEEE format.

---

## SECTION 2: DESIGN LIMITATIONS AFFECTING PAPER CLAIMS

---

### L1: Inconsistent Sample Sizes Across Models
**Problem**: Quantum experiments use ≤40 samples; classical experiments use
up to 400 samples in the same DB. The n=80 RBF SVM (Exp 1, acc=1.0) used
twice the training data as the quantum experiments.
**Impact on paper**: Cannot directly compare Exp 1 (classical, n=80) with
quantum experiments (n=30-40) as evidence of "classical superiority."
**Fix**: Run all comparisons with identical n. The only fair comparison
currently in DB is Experiment 51 (quantum + classical on exact same 24-train, 6-test split).

---

### L2: requirements.txt vs Actual Versions
**Problem**: requirements.txt specifies qiskit==1.1.0 but actual installed
version is 2.6.2. This required a code fix (data pre-scaling instead of data_map_func).
**Impact on paper**: Must document actual versions (2.6.2) in reproducibility section.
Must mention the Qiskit 2.x compatibility fix.
**Fix**: Update requirements.txt to reflect actual versions.

---

### L3: Citation Error
**Problem**: "Roy & Cover (2007)" should be "Roy & Vetterli (2007)".
**Impact on paper**: Incorrect citation would be caught by reviewers.
**Fix**: Use Roy & Vetterli (2007) in the paper.

---

## SECTION 3: PRIORITY ORDER FOR ADDITIONAL EXPERIMENTS

| Priority | Item | Time Required | Impact on Paper |
|----------|------|---------------|----------------|
| 1 | Extract 3q+4q data from Exp 38 | 5 minutes | High |
| 2 | Generate all publication figures | 30 minutes | Essential |
| 3 | Add hardware specs to paper | 5 minutes | Required |
| 4 | Run 5-seed repeated trials (n=40, 2q) | 20 minutes | High |
| 5 | Full 7-point bandwidth sweep | 15 minutes | Recommended |
| 6 | CV-tune quantum SVM C | 30 minutes | Recommended |
| 7 | Larger n (100-200) experiments | 15-30 minutes | Recommended |
| 8 | Circles dataset experiments | 15 minutes | Optional |
