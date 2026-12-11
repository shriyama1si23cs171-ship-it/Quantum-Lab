"""Quantum kernel analysis API routes."""

import logging
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from sqlalchemy.orm import Session
from datetime import datetime

from app.database.database import get_db
from app.models.experiment import Experiment, ExperimentStatus
from app.schemas.experiment import (
    BandwidthAnalysisConfig,
    ConcentrationAnalysisConfig,
    QuantumKernelConfig,
    DatasetConfig,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/quantum", tags=["quantum"])


def _run_bandwidth_task(experiment_id: int, config: dict, db_url: str):
    """Background bandwidth analysis task."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from app.experiments.bandwidth_experiment import run_bandwidth_analysis

    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    LocalSession = sessionmaker(bind=engine)
    db = LocalSession()
    try:
        exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
        exp.status = ExperimentStatus.RUNNING.value
        exp.updated_at = datetime.utcnow()
        db.commit()

        results = run_bandwidth_analysis(**config)

        # Aggregate metrics for top-level storage
        q_results = [r for r in results.get("quantum_results", []) if r.get("status") == "success"]
        if q_results:
            best = max(q_results, key=lambda r: r["metrics"]["accuracy"])
            m = best["metrics"]
            ks = best.get("kernel_statistics", {})
            exp.accuracy = m.get("accuracy")
            exp.f1_score = m.get("f1_score")
            exp.kernel_mean = ks.get("off_diag_mean")
            exp.kernel_variance = ks.get("off_diag_variance")
            exp.kernel_std = ks.get("off_diag_std")
            exp.effective_rank = ks.get("effective_rank")
            exp.total_time = results.get("total_time")

        exp.set_results(results)
        exp.status = ExperimentStatus.COMPLETED.value
        exp.completed_at = datetime.utcnow()
        exp.updated_at = datetime.utcnow()
        db.commit()

    except Exception as e:
        logger.error(f"Bandwidth experiment {experiment_id} failed: {e}", exc_info=True)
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


def _run_concentration_task(experiment_id: int, config: dict, db_url: str):
    """Background concentration analysis task."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from app.experiments.concentration_experiment import run_concentration_analysis

    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    LocalSession = sessionmaker(bind=engine)
    db = LocalSession()
    try:
        exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
        exp.status = ExperimentStatus.RUNNING.value
        exp.updated_at = datetime.utcnow()
        db.commit()

        results = run_concentration_analysis(**config)

        # Store summary stats
        all_results = results.get("results_by_qubits", []) + results.get("results_by_depth", [])
        successful = [r for r in all_results if r.get("status") == "success"]
        if successful:
            variances = [r["kernel_statistics"]["off_diag_variance"] for r in successful]
            exp.kernel_variance = sum(variances) / len(variances)
            exp.total_time = results.get("total_time")

        exp.set_results(results)
        exp.status = ExperimentStatus.COMPLETED.value
        exp.completed_at = datetime.utcnow()
        exp.updated_at = datetime.utcnow()
        db.commit()

    except Exception as e:
        logger.error(f"Concentration experiment {experiment_id} failed: {e}", exc_info=True)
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


@router.post("/bandwidth")
def start_bandwidth_analysis(
    config: BandwidthAnalysisConfig,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Start a bandwidth (input scaling) analysis experiment."""
    from app.core.config import settings

    dc = config.dataset_config
    qc = config.quantum_config

    exp = Experiment(
        name=f"Bandwidth Analysis - {dc.name}",
        description=f"Input scaling sweep: {config.scaling_values}",
        model_type="bandwidth_analysis",
        dataset_name=dc.name,
        n_samples=dc.n_samples,
        n_features=dc.n_features,
        noise=dc.noise,
        test_size=dc.test_size,
        random_seed=dc.random_seed,
        n_qubits=qc.n_qubits,
        circuit_depth=qc.circuit_depth,
        input_scaling=qc.input_scaling,
        feature_map_type=qc.feature_map_type,
        status=ExperimentStatus.PENDING.value,
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)

    task_config = {
        "dataset_name": dc.name,
        "n_samples": dc.n_samples,
        "n_features": dc.n_features,
        "noise": dc.noise,
        "test_size": dc.test_size,
        "random_seed": dc.random_seed,
        "n_qubits": qc.n_qubits,
        "circuit_depth": qc.circuit_depth,
        "feature_map_type": qc.feature_map_type,
        "scaling_values": config.scaling_values,
        "include_classical": config.include_classical_comparison,
    }

    background_tasks.add_task(_run_bandwidth_task, exp.id, task_config, settings.DATABASE_URL)

    return {"experiment_id": exp.id, "status": "pending", "message": "Bandwidth analysis started."}


@router.post("/concentration")
def start_concentration_analysis(
    config: ConcentrationAnalysisConfig,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Start a kernel concentration analysis experiment."""
    from app.core.config import settings

    dc = config.dataset_config

    exp = Experiment(
        name=f"Concentration Analysis - {dc.name}",
        description=f"Qubits: {config.qubit_counts}, Depths: {config.circuit_depths}",
        model_type="concentration_analysis",
        dataset_name=dc.name,
        n_samples=dc.n_samples,
        n_features=min(dc.n_features, max(config.qubit_counts)),
        noise=dc.noise,
        test_size=dc.test_size,
        random_seed=dc.random_seed,
        input_scaling=config.input_scaling,
        feature_map_type=config.feature_map_type,
        status=ExperimentStatus.PENDING.value,
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)

    task_config = {
        "dataset_name": dc.name,
        "n_samples": dc.n_samples,
        "noise": dc.noise,
        "test_size": dc.test_size,
        "random_seed": dc.random_seed,
        "qubit_counts": config.qubit_counts,
        "circuit_depths": config.circuit_depths,
        "input_scaling": config.input_scaling,
        "feature_map_type": config.feature_map_type,
    }

    background_tasks.add_task(_run_concentration_task, exp.id, task_config, settings.DATABASE_URL)

    return {"experiment_id": exp.id, "status": "pending", "message": "Concentration analysis started."}
