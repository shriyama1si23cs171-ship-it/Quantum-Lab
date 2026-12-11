# Project Overview

## Title
**Quantum Kernels: When Do They Stop Being Useful?**  
Bandwidth, Concentration and Classical Baselines

## Type
Quantum Machine Learning Research and Experimental Analysis Platform

## Purpose
An interactive full-stack research platform that investigates the practical
usefulness and limitations of quantum kernel methods through reproducible
experiments. The platform does not assume any outcome — it measures and
reports what actually happens under different configurations.

## Research Questions Addressed

1. How does input scaling (bandwidth) affect quantum kernel similarity and
   classification performance?
2. Do quantum kernel values concentrate (converge to a constant) as the
   quantum circuit grows deeper or wider?
3. When does a quantum kernel SVM underperform a tuned classical SVM?
4. What is the effective rank of a quantum kernel matrix, and how does
   it relate to the kernel's discriminative power?
5. What conditions are necessary (but not sufficient) for quantum advantage
   in supervised classification?

## Architecture Summary

```
Browser (React/Vite)
       ↕  REST / JSON
FastAPI (Python 3.11)
       ↕
SQLite (SQLAlchemy ORM)
       ↕
Quantum Engine (Qiskit 2.x)   Classical Engine (scikit-learn)
```

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Pre-scale data before kernel computation | Qiskit 2.x `data_map_func` receives `ParameterExpression` objects during circuit construction, not plain floats. Pre-multiplying X by α is mathematically equivalent to modifying the encoding function. |
| `precomputed` kernel SVC over QSVC | More reliable across Qiskit-ML versions; no dependency on QSVC API stability. |
| Background tasks for experiments | Prevents HTTP timeout; allows UI polling for status. |
| CV-tuned classical hyperparameters | Ensures fair comparison; prevents test-data leakage. |
| SQLite | Sufficient for research scale; replaceable with PostgreSQL for production. |

## Modules

| Module | Description |
|--------|-------------|
| Dashboard | Real-time statistics from actual experiment data |
| Dataset Explorer | Built-in and CSV datasets with feature visualisation |
| Quantum Kernel | Single fidelity quantum kernel SVM experiment |
| Bandwidth Analysis | Sweep of input scaling values α |
| Concentration Analysis | Qubit count and depth sweeps for kernel concentration |
| Classical Baselines | Linear and RBF SVM with CV-tuned hyperparameters |
| Model Comparison | Side-by-side metrics with radar charts |
| Experiment Management | Full CRUD with PDF/CSV export |
| Reports | PDF and CSV download for all completed experiments |
