# Requirements

## Functional Requirements

### FR-01: Dataset Management
- Support built-in datasets: Two Moons, Circles, Iris, Breast Cancer Wisconsin
- Accept CSV file uploads with column selection
- Display sample rows, class distribution, feature statistics
- Configurable n_samples, noise, test_size, random_seed

### FR-02: Quantum Kernel Engine
- Compute fidelity quantum kernel K(x,z) = |⟨φ(x)|φ(z)⟩|²
- Support ZZFeatureMap, ZFeatureMap, PauliFeatureMap
- Configurable n_qubits (1–8), circuit_depth (1–5), input_scaling (0.01–10)
- Input scaling applied by pre-scaling data: X → α·X
- Validate kernel matrix: symmetry, diagonal, PSD
- Compute kernel statistics: off-diagonal variance, effective rank

### FR-03: Classical Baselines
- Implement Linear SVM and RBF SVM
- Hyperparameter tuning via 5-fold CV on training data only
- No test data used in model selection
- Compute confusion matrix and classification report

### FR-04: Bandwidth Analysis
- Sweep configurable α values over a quantum kernel SVM
- Record accuracy, F1, kernel variance, effective rank per α
- Include RBF SVM baseline for comparison
- Display interactive charts

### FR-05: Concentration Analysis
- Sweep qubit counts with fixed depth
- Sweep depths with fixed qubit count
- Measure off-diagonal variance and effective rank per configuration
- Display kernel matrix heatmaps

### FR-06: Experiment Management
- Create, start, monitor, and delete experiments
- Background execution (no UI freeze)
- Status polling every 2s
- Persistent storage in SQLite
- PDF and CSV export

### FR-07: Dashboard
- Metric cards computed from actual experiment results
- Empty state when no experiments exist
- Recent experiment list with status and accuracy

### FR-08: Report Generation
- PDF report per experiment (config + metrics + methodology + limitations)
- CSV per experiment and summary CSV for all experiments
- Generated entirely from stored results, no fabricated data

## Non-Functional Requirements

### NFR-01: Correctness
- All metrics computed from actual model predictions
- No hardcoded values, mock data, or fabricated results
- Data leakage prevention enforced throughout

### NFR-02: Performance
- Classical experiments complete in < 5 seconds for n ≤ 200
- Quantum experiments (2 qubits, n=80) complete in < 60 seconds
- UI remains responsive during long experiments (background tasks)

### NFR-03: Scientific Validity
- Input scaling and RBF gamma treated as distinct parameters
- Concentration reported objectively, not assumed
- Quantum advantage not claimed without evidence

### NFR-04: Usability
- Professional visual design
- No emoji icons
- Consistent typography using Inter, Manrope, JetBrains Mono
- Responsive layout (desktop and mobile)

### NFR-05: Reproducibility
- Random seeds recorded and used consistently
- Same seed + same config → same result
