"""Application configuration using pydantic-settings."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

class Settings:
    APP_NAME: str = "Quantum Kernel Research Platform"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = f"sqlite:///{BASE_DIR}/quantum_research.db"

    # CORS
    ALLOWED_ORIGINS: list = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # Experiment defaults
    DEFAULT_RANDOM_SEED: int = 42
    DEFAULT_TEST_SIZE: float = 0.2
    MAX_QUBITS: int = 10
    MAX_CIRCUIT_DEPTH: int = 5
    MAX_SAMPLES: int = 500

    # Paths
    RESULTS_DIR: Path = BASE_DIR / "results"
    DATASETS_DIR: Path = BASE_DIR / "datasets"
    REPORTS_DIR: Path = BASE_DIR / "results" / "reports"

    def __init__(self):
        self.RESULTS_DIR.mkdir(exist_ok=True)
        self.DATASETS_DIR.mkdir(exist_ok=True)
        self.REPORTS_DIR.mkdir(exist_ok=True)


settings = Settings()
