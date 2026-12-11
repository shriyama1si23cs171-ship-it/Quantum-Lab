# Implementation Notes

## Critical Implementation Details

### Qiskit 2.x Compatibility Fix

**Problem**: In Qiskit 2.x, `ZZFeatureMap(data_map_func=...)` receives
`ParameterExpression` objects during circuit construction, not plain floats.
Any `data_map_func` that calls `float(x[0])` or multiplies by a scalar
raises `ParameterExpression with unbound parameters` at kernel evaluation time.

**Fix**: Build the standard unscaled feature map. Pre-multiply the data
before passing it to `FidelityQuantumKernel.evaluate()`:

```python
# Before (broken with Qiskit 2.x):
def data_map_func(x):
    return float(input_scaling * x[0])  # ← fails: x is ParameterExpression
fm = ZZFeatureMap(data_map_func=data_map_func)

# After (correct):
fm = ZZFeatureMap(feature_dimension=n_qubits, reps=reps)
X_scaled = input_scaling * X  # pre-scale the data
K = qkernel.evaluate(X_scaled)  # pass scaled data
```

This is mathematically equivalent: K_α(x,z) = K(αx, αz).

### Precomputed Kernel SVC

We use `sklearn.svm.SVC(kernel="precomputed")` rather than Qiskit's `QSVC`.
This avoids QSVC API version dependencies and gives more control:

```python
# Training
svc = SVC(kernel="precomputed", C=C)
svc.fit(K_train, y_train)

# Prediction
y_pred = svc.predict(K_test)   # K_test shape: (n_test, n_train)
```

The key requirement: `K_test[i, j]` must equal `K(x_test_i, x_train_j)`.

### Database Session Safety

Background tasks open their own SQLAlchemy session using the engine URL
rather than reusing the request-scoped session. This prevents "Session in
wrong thread" errors:

```python
def _run_experiment_task(exp_id: int, db_url: str):
    engine = create_engine(db_url, ...)
    Session = sessionmaker(bind=engine)
    db = Session()
    try:
        ...
    finally:
        db.close()
```

### Python Version Isolation

The workspace has Python 3.11 (pip) and Python 3.13 (default `python`).
All backend commands must explicitly use Python 3.11:

```bash
"C:\Users\shriy\AppData\Local\Programs\Python\Python311\python.exe" -m uvicorn ...
```

The `start_backend.bat` script uses this explicit path.

### Frontend Vite Proxy

Vite proxies `/api/*` requests to `http://localhost:8000`, eliminating
CORS issues during development. The `axios` client uses `/api` as baseURL.

```typescript
// vite.config.ts
proxy: {
  '/api': { target: 'http://localhost:8000', changeOrigin: true }
}
```

## File Structure

```
backend/app/
├── api/
│   ├── datasets.py        # GET /datasets/, GET /datasets/{name}/info
│   ├── experiments.py     # POST, GET, DELETE /experiments/
│   ├── quantum.py         # POST /quantum/bandwidth, /quantum/concentration
│   └── reports.py         # GET /reports/{id}/pdf, /csv
├── core/config.py         # Settings, paths, defaults
├── database/database.py   # Engine, Session, init_db()
├── models/experiment.py   # SQLAlchemy Experiment model
├── schemas/experiment.py  # Pydantic request/response schemas
├── services/
│   └── dataset_service.py # load_dataset(), prepare_data()
├── quantum_engine/
│   ├── feature_maps.py    # get_feature_map()
│   ├── kernel.py          # compute_quantum_kernel_matrix(), statistics
│   └── classifier.py      # train_quantum_svm(), predict_quantum_svm()
├── classical_engine/
│   └── models.py          # train_linear_svm(), train_rbf_svm()
├── evaluation/
│   └── metrics.py         # compute_classification_metrics()
├── experiments/
│   ├── quantum_experiment.py     # Full quantum SVM pipeline
│   ├── classical_experiment.py   # Full classical SVM pipeline
│   ├── bandwidth_experiment.py   # α sweep pipeline
│   └── concentration_experiment.py # qubit/depth sweep pipeline
├── reports/
│   └── pdf_generator.py   # ReportLab PDF generation
└── main.py                # FastAPI app, CORS, routers, startup

frontend/src/
├── App.tsx                # Router
├── layouts/MainLayout.tsx # Sidebar + mobile nav
├── pages/                 # 9 page components
├── components/            # StatusBadge, MetricCard, KernelHeatmap, ...
├── services/api.ts        # Axios client
├── hooks/usePolling.ts    # Experiment status polling
└── types/index.ts         # TypeScript interfaces
```
