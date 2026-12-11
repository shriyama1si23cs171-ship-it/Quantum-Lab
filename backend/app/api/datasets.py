"""Dataset API routes."""

import io
import json
import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import Optional

from app.services.dataset_service import get_dataset_info, AVAILABLE_DATASETS, load_dataset
from app.schemas.experiment import DatasetConfig, DatasetPreview

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


@router.get("/")
def list_datasets():
    """List all available built-in datasets."""
    return {
        "datasets": [
            {"id": k, "name": k, "description": v}
            for k, v in AVAILABLE_DATASETS.items()
        ]
    }


@router.get("/{dataset_name}/info")
def get_dataset_preview(
    dataset_name: str,
    n_samples: int = 100,
    n_features: int = 2,
    noise: float = 0.1,
    random_seed: int = 42,
):
    """Get dataset metadata and preview."""
    if dataset_name not in AVAILABLE_DATASETS:
        raise HTTPException(status_code=404, detail=f"Dataset '{dataset_name}' not found.")
    try:
        info = get_dataset_info(
            name=dataset_name,
            n_samples=n_samples,
            n_features=n_features,
            noise=noise,
            random_seed=random_seed,
        )
        return info
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    """Upload and preview a CSV dataset."""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    content = await file.read()
    try:
        df = pd.read_csv(io.StringIO(content.decode("utf-8")))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {e}")

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV is empty.")

    missing = int(df.isnull().sum().sum())
    stats = {}
    for col in df.select_dtypes(include=[np.number]).columns:
        stats[col] = {
            "mean": float(df[col].mean()),
            "std": float(df[col].std()),
            "min": float(df[col].min()),
            "max": float(df[col].max()),
        }

    return {
        "filename": file.filename,
        "n_rows": len(df),
        "n_cols": len(df.columns),
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "missing_values": missing,
        "sample_rows": df.head(10).to_dict(orient="records"),
        "statistics": stats,
    }
