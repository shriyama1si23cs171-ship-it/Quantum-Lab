"""SQLAlchemy ORM models for experiment persistence."""

import json
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.orm import declarative_base
import enum

# Use the shared Base so init_db() creates this table
Base = declarative_base()


class ExperimentStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class ModelType(str, enum.Enum):
    QUANTUM_KERNEL = "quantum_kernel"
    LINEAR_SVM = "linear_svm"
    RBF_SVM = "rbf_svm"
    BANDWIDTH_ANALYSIS = "bandwidth_analysis"
    CONCENTRATION_ANALYSIS = "concentration_analysis"


class Experiment(Base):
    __tablename__ = "experiments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), default=ExperimentStatus.PENDING.value)
    model_type = Column(String(50), nullable=False)

    # Dataset config
    dataset_name = Column(String(100), nullable=False)
    n_samples = Column(Integer, default=100)
    n_features = Column(Integer, default=2)
    noise = Column(Float, default=0.1)
    test_size = Column(Float, default=0.2)
    random_seed = Column(Integer, default=42)

    # Quantum config
    n_qubits = Column(Integer, nullable=True)
    circuit_depth = Column(Integer, nullable=True)
    input_scaling = Column(Float, nullable=True)
    feature_map_type = Column(String(50), nullable=True)

    # Classical config
    classical_kernel = Column(String(50), nullable=True)
    svm_c = Column(Float, nullable=True)
    svm_gamma = Column(String(50), nullable=True)

    # Performance metrics (stored as JSON strings)
    accuracy = Column(Float, nullable=True)
    precision = Column(Float, nullable=True)
    recall = Column(Float, nullable=True)
    f1_score = Column(Float, nullable=True)

    # Kernel statistics
    kernel_mean = Column(Float, nullable=True)
    kernel_variance = Column(Float, nullable=True)
    kernel_std = Column(Float, nullable=True)
    effective_rank = Column(Float, nullable=True)

    # Timing
    training_time = Column(Float, nullable=True)
    prediction_time = Column(Float, nullable=True)
    total_time = Column(Float, nullable=True)

    # Full results as JSON
    results_json = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    def set_results(self, data: dict):
        self.results_json = json.dumps(data, default=str)

    def get_results(self) -> dict:
        if self.results_json:
            return json.loads(self.results_json)
        return {}
