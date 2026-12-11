"""
Experiment management API routes.
Handles creation, retrieval, status, and deletion of experiments.
Long-running experiments are executed via background tasks.
"""

import json
import logging
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.experiment import Experiment, ExperimentStatus
from app.schemas.experiment import (
    ExperimentCreate,
    ExperimentResponse,
    ExperimentList,
    DashboardStats,
    BandwidthAnalysisConfig,
    ConcentrationAnalysisConfig,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/experiments", tags=["experiments"])


def _run_experiment_task(experiment_id: int, db_url: str):
    """Background task executor for quantum/classical experiments."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    LocalSession = sessionmaker(bind=engine)
    db = LocalSession()

    try:
        exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
        if not exp:
            return

        exp.status = ExperimentStatus.RUNNING.value
        exp.updated_at = datetime.utcnow()
        db.commit()

        model_type = exp.model_type
        results = {}

        if model_type == "quantum_kernel":
            from app.experiments.quantum_experiment import run_quantum_kernel_experiment
            results = run_quantum_kernel_experiment(
                dataset_name=exp.dataset_name,
                n_samples=exp.n_samples,
                n_features=exp.n_features,
                noise=exp.noise,
                test_size=exp.test_size,
                random_seed=exp.random_seed,
                n_qubits=exp.n_qubits or 2,
                circuit_depth=exp.circuit_depth or 2,
                input_scaling=exp.input_scaling or 1.0,
                feature_map_type=exp.feature_map_type or "ZZFeatureMap",
                svm_c=exp.svm_c or 1.0,
            )

        elif model_type in ("linear_svm", "rbf_svm"):
            from app.experiments.classical_experiment import run_classical_experiment
            kernel = "linear" if model_type == "linear_svm" else "rbf"
            results = run_classical_experiment(
                dataset_name=exp.dataset_name,
                n_samples=exp.n_samples,
                n_features=exp.n_features,
                noise=exp.noise,
                test_size=exp.test_size,
                random_seed=exp.random_seed,
                kernel_type=kernel,
                C=exp.svm_c,
                gamma=exp.svm_gamma,
            )

        # Store results
        metrics = results.get("metrics", {})
        exp.accuracy = metrics.get("accuracy")
        exp.precision = metrics.get("precision")
        exp.recall = metrics.get("recall")
        exp.f1_score = metrics.get("f1_score")
        exp.training_time = metrics.get("training_time")
        exp.prediction_time = metrics.get("prediction_time")
        exp.total_time = results.get("total_time")

        ks = results.get("kernel_statistics", {})
        exp.kernel_mean = ks.get("off_diag_mean")
        exp.kernel_variance = ks.get("off_diag_variance")
        exp.kernel_std = ks.get("off_diag_std")
        exp.effective_rank = ks.get("effective_rank")

        exp.set_results(results)
        exp.status = ExperimentStatus.COMPLETED.value
        exp.completed_at = datetime.utcnow()
        exp.updated_at = datetime.utcnow()
        db.commit()

    except Exception as e:
        logger.error(f"Experiment {experiment_id} failed: {e}", exc_info=True)
        try:
            exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
            if exp:
                exp.status = ExperimentStatus.FAILED.value
                exp.error_message = str(e)
                exp.updated_at = datetime.utcnow()
                db.commit()
        except Exception:
            pass
    finally:
        db.close()


@router.post("/", response_model=ExperimentResponse)
def create_experiment(
    config: ExperimentCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Create and start an experiment in the background."""
    from app.core.config import settings

    exp = Experiment(
        name=config.name,
        description=config.description,
        model_type=config.model_type,
        dataset_name=config.dataset_config.name,
        n_samples=config.dataset_config.n_samples,
        n_features=config.dataset_config.n_features,
        noise=config.dataset_config.noise,
        test_size=config.dataset_config.test_size,
        random_seed=config.dataset_config.random_seed,
        status=ExperimentStatus.PENDING.value,
    )

    if config.quantum_config:
        exp.n_qubits = config.quantum_config.n_qubits
        exp.circuit_depth = config.quantum_config.circuit_depth
        exp.input_scaling = config.quantum_config.input_scaling
        exp.feature_map_type = config.quantum_config.feature_map_type

    if config.classical_config:
        exp.classical_kernel = config.classical_config.kernel
        exp.svm_c = config.classical_config.C
        exp.svm_gamma = config.classical_config.gamma

    db.add(exp)
    db.commit()
    db.refresh(exp)

    background_tasks.add_task(_run_experiment_task, exp.id, settings.DATABASE_URL)

    return exp


@router.get("/", response_model=ExperimentList)
def list_experiments(
    skip: int = 0,
    limit: int = 50,
    model_type: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """List experiments with optional filtering."""
    query = db.query(Experiment)
    if model_type:
        query = query.filter(Experiment.model_type == model_type)
    if status:
        query = query.filter(Experiment.status == status)

    total = query.count()
    experiments = query.order_by(Experiment.created_at.desc()).offset(skip).limit(limit).all()

    return {"experiments": experiments, "total": total}


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Calculate dashboard statistics from actual experiment results."""
    total = db.query(Experiment).count()

    quantum_count = db.query(Experiment).filter(
        Experiment.model_type.in_(["quantum_kernel", "bandwidth_analysis", "concentration_analysis"])
    ).count()

    classical_count = db.query(Experiment).filter(
        Experiment.model_type.in_(["linear_svm", "rbf_svm"])
    ).count()

    # Best accuracy from completed experiments
    completed = db.query(Experiment).filter(
        Experiment.status == ExperimentStatus.COMPLETED.value,
        Experiment.accuracy.isnot(None),
    ).all()

    best_accuracy = None
    if completed:
        accuracies = [e.accuracy for e in completed if e.accuracy is not None]
        if accuracies:
            best_accuracy = max(accuracies)

    # Average kernel variance
    with_variance = [e for e in completed if e.kernel_variance is not None]
    avg_kernel_variance = None
    if with_variance:
        avg_kernel_variance = sum(e.kernel_variance for e in with_variance) / len(with_variance)

    recent = (
        db.query(Experiment)
        .order_by(Experiment.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "total_experiments": total,
        "quantum_experiments": quantum_count,
        "classical_experiments": classical_count,
        "best_accuracy": best_accuracy,
        "avg_kernel_variance": avg_kernel_variance,
        "recent_experiments": recent,
    }


@router.get("/{experiment_id}", response_model=ExperimentResponse)
def get_experiment(experiment_id: int, db: Session = Depends(get_db)):
    """Get a single experiment by ID."""
    exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail=f"Experiment {experiment_id} not found.")
    return exp


@router.get("/{experiment_id}/results")
def get_experiment_results(experiment_id: int, db: Session = Depends(get_db)):
    """Get full experiment results JSON."""
    exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail=f"Experiment {experiment_id} not found.")
    if exp.status != ExperimentStatus.COMPLETED.value:
        raise HTTPException(status_code=400, detail=f"Experiment is {exp.status}, not completed.")
    return exp.get_results()


@router.delete("/{experiment_id}")
def delete_experiment(experiment_id: int, db: Session = Depends(get_db)):
    """Delete an experiment record."""
    exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail=f"Experiment {experiment_id} not found.")
    if exp.status == ExperimentStatus.RUNNING.value:
        raise HTTPException(status_code=400, detail="Cannot delete a running experiment.")
    db.delete(exp)
    db.commit()
    return {"message": f"Experiment {experiment_id} deleted."}
