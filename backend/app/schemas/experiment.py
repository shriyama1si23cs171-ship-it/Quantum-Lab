"""Pydantic schemas for request/response validation."""

from __future__ import annotations
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum


class ExperimentStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class ModelType(str, Enum):
    QUANTUM_KERNEL = "quantum_kernel"
    LINEAR_SVM = "linear_svm"
    RBF_SVM = "rbf_svm"
    BANDWIDTH_ANALYSIS = "bandwidth_analysis"
    CONCENTRATION_ANALYSIS = "concentration_analysis"


class FeatureMapType(str, Enum):
    ZZ_FEATURE_MAP = "ZZFeatureMap"
    Z_FEATURE_MAP = "ZFeatureMap"
    PAULI_FEATURE_MAP = "PauliFeatureMap"


# ---- Dataset Schemas ----

class DatasetConfig(BaseModel):
    name: str = Field(..., description="Dataset name: two_moons, circles, iris, breast_cancer")
    n_samples: int = Field(default=100, ge=20, le=500)
    n_features: int = Field(default=2, ge=2, le=10)
    noise: float = Field(default=0.1, ge=0.0, le=1.0)
    test_size: float = Field(default=0.2, ge=0.1, le=0.5)
    random_seed: int = Field(default=42)
    feature_indices: Optional[List[int]] = None


class DatasetPreview(BaseModel):
    name: str
    n_samples: int
    n_features: int
    n_classes: int
    class_distribution: Dict[str, int]
    feature_names: List[str]
    sample_rows: List[Dict[str, Any]]
    missing_values: int
    statistics: Dict[str, Any]


# ---- Quantum Experiment Schemas ----

class QuantumKernelConfig(BaseModel):
    n_qubits: int = Field(default=2, ge=1, le=8)
    circuit_depth: int = Field(default=2, ge=1, le=5)
    input_scaling: float = Field(default=1.0, ge=0.01, le=10.0)
    feature_map_type: str = Field(default="ZZFeatureMap")


class ClassicalConfig(BaseModel):
    kernel: str = Field(default="rbf", description="linear, rbf, poly")
    C: float = Field(default=1.0, ge=0.001, le=1000.0)
    gamma: str = Field(default="scale", description="scale, auto, or float")


class ExperimentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    model_type: str
    dataset_config: DatasetConfig
    quantum_config: Optional[QuantumKernelConfig] = None
    classical_config: Optional[ClassicalConfig] = None


class BandwidthAnalysisConfig(BaseModel):
    dataset_config: DatasetConfig
    quantum_config: QuantumKernelConfig
    scaling_values: List[float] = Field(
        default=[0.1, 0.25, 0.5, 1.0, 1.5, 2.0, 3.0],
        description="Input scaling values to sweep"
    )
    include_classical_comparison: bool = True


class ConcentrationAnalysisConfig(BaseModel):
    dataset_config: DatasetConfig
    qubit_counts: List[int] = Field(default=[2, 3, 4])
    circuit_depths: List[int] = Field(default=[1, 2, 3])
    input_scaling: float = Field(default=1.0)
    feature_map_type: str = Field(default="ZZFeatureMap")


# ---- Response Schemas ----

class KernelStatistics(BaseModel):
    mean: float
    variance: float
    std: float
    min_val: float
    max_val: float
    effective_rank: Optional[float] = None
    condition_number: Optional[float] = None
    is_psd: bool = True


class PerformanceMetrics(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    training_time: float
    prediction_time: float
    confusion_matrix: Optional[List[List[int]]] = None
    classification_report: Optional[Dict[str, Any]] = None


class ExperimentResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    status: str
    model_type: str
    dataset_name: str
    n_samples: int
    n_features: int
    noise: float
    test_size: float
    random_seed: int
    n_qubits: Optional[int]
    circuit_depth: Optional[int]
    input_scaling: Optional[float]
    feature_map_type: Optional[str]
    classical_kernel: Optional[str]
    accuracy: Optional[float]
    precision: Optional[float]
    recall: Optional[float]
    f1_score: Optional[float]
    kernel_mean: Optional[float]
    kernel_variance: Optional[float]
    kernel_std: Optional[float]
    effective_rank: Optional[float]
    training_time: Optional[float]
    prediction_time: Optional[float]
    total_time: Optional[float]
    results_json: Optional[str]
    error_message: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class ExperimentList(BaseModel):
    experiments: List[ExperimentResponse]
    total: int


class DashboardStats(BaseModel):
    total_experiments: int
    quantum_experiments: int
    classical_experiments: int
    best_accuracy: Optional[float]
    avg_kernel_variance: Optional[float]
    recent_experiments: List[ExperimentResponse]
