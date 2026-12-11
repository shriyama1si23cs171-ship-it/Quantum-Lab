"""Report generation API routes."""

import csv
import io
import json
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse, Response
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.experiment import Experiment, ExperimentStatus

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/{experiment_id}/pdf")
def download_experiment_pdf(experiment_id: int, db: Session = Depends(get_db)):
    """Generate and download a PDF report for an experiment."""
    exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    if exp.status != ExperimentStatus.COMPLETED.value:
        raise HTTPException(status_code=400, detail="Experiment is not completed.")

    try:
        from app.reports.pdf_generator import generate_experiment_pdf
        exp_dict = {
            "id": exp.id,
            "name": exp.name,
            "status": exp.status,
            "model_type": exp.model_type,
            "created_at": str(exp.created_at),
            "dataset_name": exp.dataset_name,
            "n_samples": exp.n_samples,
            "n_features": exp.n_features,
            "noise": exp.noise,
            "test_size": exp.test_size,
            "random_seed": exp.random_seed,
            "n_qubits": exp.n_qubits,
            "circuit_depth": exp.circuit_depth,
            "input_scaling": exp.input_scaling,
            "feature_map_type": exp.feature_map_type,
            "classical_kernel": exp.classical_kernel,
            "svm_c": exp.svm_c,
            "accuracy": exp.accuracy,
            "precision": exp.precision,
            "recall": exp.recall,
            "f1_score": exp.f1_score,
            "training_time": exp.training_time,
            "prediction_time": exp.prediction_time,
            "kernel_mean": exp.kernel_mean,
            "kernel_variance": exp.kernel_variance,
            "kernel_std": exp.kernel_std,
            "effective_rank": exp.effective_rank,
        }
        pdf_bytes = generate_experiment_pdf(exp_dict)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="experiment_{experiment_id}_report.pdf"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{experiment_id}/csv")
def download_experiment_csv(experiment_id: int, db: Session = Depends(get_db)):
    """Download experiment results as CSV."""
    exp = db.query(Experiment).filter(Experiment.id == experiment_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found.")

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["Field", "Value"])
    rows = [
        ("id", exp.id), ("name", exp.name), ("status", exp.status),
        ("model_type", exp.model_type), ("dataset_name", exp.dataset_name),
        ("n_samples", exp.n_samples), ("n_features", exp.n_features),
        ("noise", exp.noise), ("test_size", exp.test_size), ("random_seed", exp.random_seed),
        ("n_qubits", exp.n_qubits), ("circuit_depth", exp.circuit_depth),
        ("input_scaling", exp.input_scaling), ("feature_map_type", exp.feature_map_type),
        ("classical_kernel", exp.classical_kernel),
        ("accuracy", exp.accuracy), ("precision", exp.precision),
        ("recall", exp.recall), ("f1_score", exp.f1_score),
        ("training_time", exp.training_time), ("prediction_time", exp.prediction_time),
        ("kernel_mean", exp.kernel_mean), ("kernel_variance", exp.kernel_variance),
        ("kernel_std", exp.kernel_std), ("effective_rank", exp.effective_rank),
        ("total_time", exp.total_time),
        ("created_at", exp.created_at), ("completed_at", exp.completed_at),
    ]
    for row in rows:
        writer.writerow(row)

    output.seek(0)
    return StreamingResponse(
        io.StringIO(output.getvalue()),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="experiment_{experiment_id}.csv"'
        }
    )


@router.get("/summary/csv")
def download_all_experiments_csv(db: Session = Depends(get_db)):
    """Download all experiments summary as CSV."""
    experiments = db.query(Experiment).order_by(Experiment.created_at.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "name", "status", "model_type", "dataset_name",
        "n_samples", "n_features", "n_qubits", "circuit_depth",
        "input_scaling", "accuracy", "f1_score", "kernel_variance",
        "effective_rank", "training_time", "total_time", "created_at"
    ])

    for e in experiments:
        writer.writerow([
            e.id, e.name, e.status, e.model_type, e.dataset_name,
            e.n_samples, e.n_features, e.n_qubits, e.circuit_depth,
            e.input_scaling, e.accuracy, e.f1_score, e.kernel_variance,
            e.effective_rank, e.training_time, e.total_time, e.created_at
        ])

    output.seek(0)
    return StreamingResponse(
        io.StringIO(output.getvalue()),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="experiments_summary.csv"'}
    )
