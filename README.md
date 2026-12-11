# Quantum Kernel Research Platform

**Quantum Kernels: When Do They Stop Being Useful?**  
*Bandwidth, Concentration and Classical Baselines*

A complete interactive full-stack research platform for investigating the
practical usefulness and limitations of quantum kernel methods.

---

## Quick Start

### Prerequisites

- Python 3.11 (with pip)
- Node.js 18+ and npm
- ~2 GB disk space (Qiskit + dependencies)

### First-time setup

```bat
REM Run from the project root
setup.bat
```

### Start the application

**Terminal 1 — Backend:**
```bat
start_backend.bat
```

**Terminal 2 — Frontend:**
```bat
start_frontend.bat
```

**Open in browser:** http://localhost:5173

API documentation: http://localhost:8000/api/docs

---

## What This Platform Does

The platform investigates five research questions through real experiments:

| Question | Module |
|----------|--------|
| How does input scaling α affect kernel similarity? | Bandwidth Analysis |
| Do kernels concentrate as qubit count increases? | Concentration Analysis |
| Does depth increase cause concentration? | Concentration Analysis |
| When does quantum SVM underperform classical? | Model Comparison |
| What is the effective rank of a quantum kernel? | All quantum modules |

All results come from real Qiskit quantum kernel computations — no fake data,
no hardcoded metrics.

---

## Research Modules

| Page | URL | Description |
|------|-----|-------------|
| Dashboard | / | Statistics and recent experiments |
| Dataset Explorer | /datasets | Configure, preview, visualise datasets |
| Quantum Kernel | /quantum-kernel | Single fidelity quantum kernel SVM |
| Bandwidth Analysis | /bandwidth | Sweep input scaling α |
| Concentration Analysis | /concentration | Qubit/depth sweeps |
| Classical Baselines | /classical | Linear and RBF SVM (CV-tuned) |
| Model Comparison | /comparison | Side-by-side metrics |
| Experiments | /experiments | Manage all experiment records |
| Reports | /reports | PDF and CSV exports |

---

## Technical Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts |
| Backend | Python 3.11, FastAPI, SQLAlchemy, SQLite |
| Quantum | Qiskit 2.6.2, qiskit-machine-learning 0.9.1, StatevectorSampler |
| Classical ML | scikit-learn 1.9.1 (SVC) |
| Reports | ReportLab 5.x |

---

## Important Research Notes

1. **Simulator, not hardware**: All quantum computations use Qiskit's
   `StatevectorSampler` — exact noiseless simulation on a classical computer.

2. **Input scaling compatibility**: With Qiskit 2.x, input scaling is
   implemented as data pre-multiplication (`X → α·X`) rather than modifying
   `data_map_func`. This is mathematically equivalent.

3. **Fair comparison**: Classical SVMs are hyperparameter-tuned via 5-fold
   cross-validation on training data only. Identical data splits are used
   for all models in a comparison.

4. **No quantum advantage claims**: Higher accuracy does not demonstrate
   quantum advantage. Concentration is a hypothesis under investigation,
   not an assumed result.

5. **Performance limits**: Statevector simulation scales as O(2^n) in memory.
   Experiments with more than 6 qubits will be slow. Sample sizes above
   200 increase runtime significantly.

---

## Project Structure

```
quantum-kernel-research/
├── backend/
│   ├── app/
│   │   ├── api/              # FastAPI route handlers
│   │   ├── core/config.py    # Settings
│   │   ├── database/         # SQLAlchemy engine + session
│   │   ├── models/           # Experiment ORM model
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Dataset loading + preprocessing
│   │   ├── quantum_engine/   # Feature maps, kernel, classifier
│   │   ├── classical_engine/ # SVM baselines + CV tuning
│   │   ├── experiments/      # Experiment pipelines
│   │   ├── evaluation/       # Metrics computation
│   │   └── reports/          # PDF generation
│   ├── tests/test_api.py     # pytest test suite
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/            # 9 application pages
│       ├── components/       # Reusable UI components
│       ├── layouts/          # App shell + navigation
│       ├── services/api.ts   # Axios API client
│       ├── hooks/            # usePolling
│       └── types/            # TypeScript interfaces
├── documentation/            # Full research documentation
├── datasets/                 # CSV dataset storage
├── results/reports/          # Generated PDF reports
├── start_backend.bat
├── start_frontend.bat
├── setup.bat
└── .gitignore
```

---

## Running Tests

```bat
cd backend
"C:\Users\<user>\AppData\Local\Programs\Python\Python311\python.exe" -m pytest tests/ -v
```

---

## Documentation

| File | Contents |
|------|----------|
| PROJECT_OVERVIEW.md | High-level design decisions |
| REQUIREMENTS.md | Functional and non-functional requirements |
| SYSTEM_ARCHITECTURE.md | Component diagram, data flows, tech versions |
| RESEARCH_METHODOLOGY.md | Protocol, metrics, fairness criteria |
| QUANTUM_ENGINE.md | Mathematical definitions, implementation |
| BANDWIDTH_ANALYSIS.md | Input scaling theory and experimental design |
| CONCENTRATION_ANALYSIS.md | Concentration hypothesis, effective rank |
| CLASSICAL_BASELINES.md | SVM models, CV tuning, comparison fairness |
| MODEL_COMPARISON.md | Metrics, visualisations, interpretation guide |
| IMPLEMENTATION.md | Critical implementation details, file structure |
| TESTING_REPORT.md | Verified endpoints, known issues |
| KNOWN_LIMITATIONS.md | Simulator limits, comparison caveats |

---

## Academic References

- Havlíček et al. (2019). "Supervised learning with quantum-enhanced feature spaces." *Nature* 567, 209–212.
- Kübler et al. (2021). "The inductive bias of quantum kernels." *NeurIPS 34*.
- Schuld & Killoran (2019). "Quantum machine learning in feature Hilbert spaces." *PRL* 122, 040504.
- Thanasilp et al. (2022). "Exponential concentration and untrainability in quantum kernel methods." *arXiv:2208.11060*.
- Roy & Cover (2007). "Effective dimension as an implicit regularizer in neural network models." *ICASSP*.
