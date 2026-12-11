# System Architecture

## Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│  Browser  (http://localhost:5173)                           │
│                                                             │
│  React 18 + TypeScript + Vite                               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │Dashboard │ │Dataset   │ │Quantum   │ │Bandwidth /   │  │
│  │          │ │Explorer  │ │Kernel    │ │Concentration │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │Classical │ │Model     │ │Experiment│ │Reports       │  │
│  │Baselines │ │Comparison│ │Mgmt      │ │              │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │
│                                                             │
│  Tailwind CSS  Framer Motion  Recharts  Lucide React        │
└──────────────────────────┬──────────────────────────────────┘
                           │  Axios  /api/*  (proxied by Vite)
┌──────────────────────────▼──────────────────────────────────┐
│  FastAPI  (http://127.0.0.1:8000)  Python 3.11              │
│                                                             │
│  API Layer (/api/*)                                         │
│  ┌──────────────┐ ┌───────────────┐ ┌──────────────────┐   │
│  │/datasets     │ │/experiments   │ │/quantum          │   │
│  │  GET list    │ │  POST create  │ │  POST /bandwidth │   │
│  │  GET info    │ │  GET list     │ │  POST /concentr. │   │
│  │  POST upload │ │  GET by id    │ └──────────────────┘   │
│  └──────────────┘ │  DELETE       │ ┌──────────────────┐   │
│                   │  GET /results │ │/reports          │   │
│                   │  GET /dashbrd │ │  GET /{id}/pdf   │   │
│                   └───────────────┘ │  GET /{id}/csv   │   │
│                                     │  GET /summary    │   │
│                                     └──────────────────┘   │
│                                                             │
│  Service Layer                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  dataset_service.py                                  │  │
│  │  load_dataset() → prepare_data() → StandardScaler   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  Quantum Engine                     Classical Engine        │
│  ┌────────────────────────┐  ┌──────────────────────────┐  │
│  │feature_maps.py         │  │models.py                 │  │
│  │  ZZFeatureMap          │  │  train_linear_svm()      │  │
│  │  ZFeatureMap           │  │  train_rbf_svm()         │  │
│  │  PauliFeatureMap       │  │  5-fold CV tuning        │  │
│  ├────────────────────────┤  └──────────────────────────┘  │
│  │kernel.py               │                                 │
│  │  pre-scale: X→α·X      │  Evaluation Engine              │
│  │  FidelityQuantumKernel │  ┌──────────────────────────┐  │
│  │  StatevectorSampler    │  │metrics.py                │  │
│  │  validate_kernel()     │  │  accuracy/precision/     │  │
│  │  kernel_statistics()   │  │  recall/f1/confusion     │  │
│  ├────────────────────────┤  └──────────────────────────┘  │
│  │classifier.py           │                                 │
│  │  SVC(precomputed)      │  Reports                        │
│  └────────────────────────┘  ┌──────────────────────────┐  │
│                              │pdf_generator.py          │  │
│  Experiment Runners          │  ReportLab PDF           │  │
│  ┌────────────────────────┐  └──────────────────────────┘  │
│  │quantum_experiment.py   │                                 │
│  │bandwidth_experiment.py │                                 │
│  │concentration_exp.py    │                                 │
│  │classical_experiment.py │                                 │
│  └────────────────────────┘                                 │
│                                                             │
│  Background Tasks (FastAPI BackgroundTasks)                 │
│  Experiments run async; UI polls /api/experiments/{id}      │
└──────────────────────────┬──────────────────────────────────┘
                           │  SQLAlchemy ORM
┌──────────────────────────▼──────────────────────────────────┐
│  SQLite  (backend/quantum_research.db)                      │
│                                                             │
│  Table: experiments                                         │
│  id, name, status, model_type, dataset_name,                │
│  n_samples, n_features, n_qubits, circuit_depth,            │
│  input_scaling, feature_map_type,                           │
│  accuracy, f1_score, kernel_variance, effective_rank,       │
│  training_time, results_json, created_at, completed_at      │
└─────────────────────────────────────────────────────────────┘
```

## Request Lifecycle — Quantum Experiment

```
1. POST /api/experiments/  {model_type: "quantum_kernel", ...}
2. Experiment row created  (status=pending)
3. BackgroundTasks.add_task(_run_experiment_task, exp.id)
4. HTTP 200 returned immediately with pending experiment
5. Background thread:
   a. Set status=running
   b. load_dataset() + prepare_data() [data leakage safe]
   c. X_scaled = α · X_train  [input scaling]
   d. FidelityQuantumKernel.evaluate(X_scaled) → K_train
   e. FidelityQuantumKernel.evaluate(X_test_scaled, X_scaled) → K_test
   f. SVC(precomputed).fit(K_train, y_train)
   g. SVC.predict(K_test) → y_pred
   h. Compute metrics + kernel statistics
   i. Set status=completed, store results_json
6. Frontend polls GET /api/experiments/{id} every 2s
7. Status transitions: pending → running → completed
```

## Data Flow — Input Scaling

```
Raw feature x ∈ ℝ
    ↓  StandardScaler (fit on training only)
Standardised x_std ∈ ℝ
    ↓  Multiply by α (input_scaling parameter)
Scaled x_q = α · x_std ∈ ℝ
    ↓  ZZFeatureMap encoding
Quantum state |φ(x_q)⟩ ∈ ℂ^{2^n}
    ↓  Fidelity kernel
K(x, z) = |⟨φ(α·x)|φ(α·z)⟩|²
```

## Technology Versions (Verified)

| Package | Version |
|---------|---------|
| Python | 3.11.x |
| FastAPI | 0.164.0 |
| Qiskit | 2.6.2 |
| qiskit-machine-learning | 0.9.1 |
| qiskit-algorithms | 0.4.0 |
| scikit-learn | 1.9.1 |
| SQLAlchemy | 2.1.9 |
| React | 18.3.1 |
| TypeScript | 5.5.3 |
| Vite | 5.3.5 |
| Tailwind CSS | 3.4.7 |
| Recharts | 2.12.7 |
| Framer Motion | 11.3.0 |
