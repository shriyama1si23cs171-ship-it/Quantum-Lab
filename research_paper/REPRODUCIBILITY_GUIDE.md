# REPRODUCIBILITY GUIDE
# Quantum Kernels: When Do They Stop Being Useful?
# ===================================================
# A researcher can reproduce all experiments using this guide.

---

## 1. Environment Setup

### 1.1 Required Versions (Actual Installed, Verified)
```
Python 3.11.9
qiskit==2.6.2
qiskit-machine-learning==0.9.1
qiskit-algorithms==0.4.0
scikit-learn==1.9.1
numpy==2.4.6
scipy==1.17.1
fastapi==0.164.0
sqlalchemy==2.1.9
```

### 1.2 Installation
```bash
pip install qiskit==2.6.2
pip install qiskit-machine-learning==0.9.1
pip install qiskit-algorithms==0.4.0
pip install scikit-learn==1.9.1 numpy==2.4.6 scipy==1.17.1
pip install fastapi uvicorn sqlalchemy python-multipart reportlab
```

### 1.3 Important: Qiskit 2.x Compatibility
The project uses data pre-scaling instead of data_map_func:
```python
# WRONG (Qiskit 2.x ParameterExpression error):
# def data_map_func(x): return float(alpha * x[0])
# fm = ZZFeatureMap(data_map_func=data_map_func)

# CORRECT (Qiskit 2.x compatible):
fm = ZZFeatureMap(feature_dimension=n_qubits, reps=reps)
X_scaled = alpha * X  # Pre-multiply data
K = qkernel.evaluate(X_scaled)
```

---

## 2. Starting the Platform

```bash
# Terminal 1 — Backend
cd E:\qc abl\quantum-kernel-research\backend
"C:\Users\<user>\AppData\Local\Programs\Python\Python311\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Frontend (optional for UI)
cd E:\qc abl\quantum-kernel-research\frontend
node_modules\.bin\vite.cmd --port 5173
```

---

## 3. Reproducing Specific Experiments

### 3.1 Reproduce Experiment 50 (Quantum Kernel, 2q, d1, α=1.0, Two Moons n=30)
```bash
curl -X POST http://127.0.0.1:8000/api/experiments/ \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Reproduce_Exp50",
    "model_type": "quantum_kernel",
    "dataset_config": {
      "name": "two_moons",
      "n_samples": 30,
      "n_features": 2,
      "noise": 0.1,
      "test_size": 0.2,
      "random_seed": 42
    },
    "quantum_config": {
      "n_qubits": 2,
      "circuit_depth": 1,
      "input_scaling": 1.0,
      "feature_map_type": "ZZFeatureMap"
    }
  }'
```
**Expected**: accuracy ≈ 0.833, f1 ≈ 0.800, effective_rank ≈ 8.797

### 3.2 Reproduce Bandwidth Sweep (Experiment 51)
```bash
curl -X POST http://127.0.0.1:8000/api/quantum/bandwidth \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_config": {
      "name": "two_moons",
      "n_samples": 30,
      "n_features": 2,
      "noise": 0.1,
      "test_size": 0.2,
      "random_seed": 42
    },
    "quantum_config": {
      "n_qubits": 2,
      "circuit_depth": 1,
      "input_scaling": 1.0,
      "feature_map_type": "ZZFeatureMap"
    },
    "scaling_values": [0.5, 1.0, 2.0],
    "include_classical_comparison": true
  }'
```
**Expected**: α=0.5→acc=0.667, α=1.0→acc=0.667, α=2.0→acc=0.667; RBF SVM→acc=0.833

### 3.3 Reproduce RBF SVM Baseline
```bash
curl -X POST http://127.0.0.1:8000/api/experiments/ \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Reproduce_RBF_SVM",
    "model_type": "rbf_svm",
    "dataset_config": {
      "name": "two_moons",
      "n_samples": 80,
      "n_features": 2,
      "noise": 0.1,
      "test_size": 0.2,
      "random_seed": 42
    }
  }'
```
**Expected**: accuracy=1.0, C=10.0, gamma=1.0

---

## 4. Extracting Full 3-Qubit and 4-Qubit Results

```python
import requests, json

# Get full results from concentration experiment 38
r = requests.get("http://127.0.0.1:8000/api/experiments/38/results")
data = r.json()

print("=== QUBIT SWEEP RESULTS ===")
for result in data["results_by_qubits"]:
    n_q = result["n_qubits"]
    d = result["circuit_depth"]
    ks = result["kernel_statistics"]
    m = result["metrics"]
    print(f"n_qubits={n_q}, depth={d}: "
          f"variance={ks['off_diag_variance']:.4f}, "
          f"eff_rank={ks['effective_rank']:.3f}, "
          f"acc={m['accuracy']:.4f}")

print("\n=== DEPTH SWEEP RESULTS ===")
for result in data["results_by_depth"]:
    n_q = result["n_qubits"]
    d = result["circuit_depth"]
    ks = result["kernel_statistics"]
    m = result["metrics"]
    print(f"n_qubits={n_q}, depth={d}: "
          f"variance={ks['off_diag_variance']:.4f}, "
          f"eff_rank={ks['effective_rank']:.3f}, "
          f"acc={m['accuracy']:.4f}")
```

---

## 5. Generating Publication Figures

```python
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
import numpy as np
import requests, json
import os

os.makedirs("research_paper/figures", exist_ok=True)

# ---- FIGURE 1: Bandwidth Analysis ----
r = requests.get("http://127.0.0.1:8000/api/experiments/51/results")
data = r.json()

successful = [x for x in data["quantum_results"] if x["status"]=="success"]
alphas = [x["input_scaling"] for x in successful]
accs   = [x["metrics"]["accuracy"]*100 for x in successful]
f1s    = [x["metrics"]["f1_score"] for x in successful]
vars_  = [x["kernel_statistics"]["off_diag_variance"] for x in successful]
ranks  = [x["kernel_statistics"]["effective_rank"] for x in successful]
rbf_acc = data["classical_result"]["metrics"]["accuracy"] * 100

fig, axes = plt.subplots(1, 3, figsize=(14, 4))
fig.suptitle("Bandwidth Analysis: ZZFeatureMap, 2 Qubits, Depth=1\nTwo Moons (n=30, noise=0.1)", fontsize=11)

axes[0].plot(alphas, accs, 'o-', color='#8B7CFF', lw=2, ms=9, label='Quantum SVM')
axes[0].axhline(rbf_acc, color='#42C99A', ls='--', lw=2, label=f'RBF SVM ({rbf_acc:.1f}%)')
axes[0].set_xlabel('Input Scaling α', fontsize=11)
axes[0].set_ylabel('Accuracy (%)', fontsize=11)
axes[0].set_title('Accuracy vs Input Scaling')
axes[0].legend(fontsize=9)
axes[0].grid(alpha=0.3)

axes[1].plot(alphas, vars_, 's-', color='#43D9E6', lw=2, ms=9)
axes[1].set_xlabel('Input Scaling α', fontsize=11)
axes[1].set_ylabel('Off-diagonal Variance', fontsize=11)
axes[1].set_title('Kernel Variance vs Input Scaling')
axes[1].grid(alpha=0.3)

axes[2].plot(alphas, ranks, '^-', color='#F0B65A', lw=2, ms=9)
axes[2].set_xlabel('Input Scaling α', fontsize=11)
axes[2].set_ylabel('Effective Rank', fontsize=11)
axes[2].set_title('Effective Rank vs Input Scaling')
axes[2].grid(alpha=0.3)

plt.tight_layout()
plt.savefig('research_paper/figures/fig_bandwidth_analysis.png', dpi=300, bbox_inches='tight')
plt.close()
print("Saved: fig_bandwidth_analysis.png")

# ---- FIGURE 2: Eigenvalue Spectrum ----
r50 = requests.get("http://127.0.0.1:8000/api/experiments/50/results")
d50 = r50.json()
eigenvalues = d50["kernel_statistics"]["eigenvalues"]
pos_eigs = [e for e in eigenvalues if e > 0]

fig, ax = plt.subplots(figsize=(8, 4))
ax.bar(range(len(pos_eigs)), sorted(pos_eigs, reverse=True),
       color='#8B7CFF', alpha=0.8, edgecolor='white', linewidth=0.5)
ax.set_xlabel('Eigenvalue Index', fontsize=11)
ax.set_ylabel('Eigenvalue', fontsize=11)
ax.set_title('Eigenvalue Spectrum of Quantum Kernel Matrix\n'
             '2 Qubits, Depth=1, α=1.0, Two Moons (n=24 train)', fontsize=11)
ax.grid(axis='y', alpha=0.3)
eff_rank = d50["kernel_statistics"]["effective_rank"]
ax.text(0.98, 0.95, f'Effective rank = {eff_rank:.2f}', transform=ax.transAxes,
        ha='right', va='top', fontsize=10, bbox=dict(boxstyle='round', facecolor='wheat'))
plt.tight_layout()
plt.savefig('research_paper/figures/fig_eigenvalue_spectrum.png', dpi=300, bbox_inches='tight')
plt.close()
print("Saved: fig_eigenvalue_spectrum.png")
```

Run this script from the project root after the backend is running.
