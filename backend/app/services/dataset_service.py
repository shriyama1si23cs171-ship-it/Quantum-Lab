"""
Dataset loading, preprocessing, and train/test splitting.

Supports built-in datasets: two_moons, circles, iris, breast_cancer.
Also supports CSV uploads (processed separately via API).

IMPORTANT: All preprocessing transformations (scaling) are fit on training
data only to prevent data leakage.
"""

import numpy as np
import pandas as pd
from typing import Tuple, Dict, Any, Optional, List
from sklearn.datasets import make_moons, make_circles, load_iris, load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder, MinMaxScaler
import logging

logger = logging.getLogger(__name__)

AVAILABLE_DATASETS = {
    "two_moons": "Two Moons (synthetic, 2 classes, nonlinear)",
    "circles": "Concentric Circles (synthetic, 2 classes, nonlinear)",
    "iris": "Iris (real, 3 classes, 4 features)",
    "breast_cancer": "Breast Cancer Wisconsin (real, 2 classes, 30 features)",
}


def load_dataset(
    name: str,
    n_samples: int = 100,
    n_features: int = 2,
    noise: float = 0.1,
    random_seed: int = 42,
    feature_indices: Optional[List[int]] = None,
) -> Tuple[np.ndarray, np.ndarray, List[str]]:
    """
    Load a dataset by name.

    Returns
    -------
    X : ndarray (n_samples, n_features)
    y : ndarray (n_samples,)
    feature_names : list of str
    """
    rng = np.random.RandomState(random_seed)

    if name == "two_moons":
        X, y = make_moons(n_samples=n_samples, noise=noise, random_state=random_seed)
        feature_names = ["feature_0", "feature_1"]

    elif name == "circles":
        X, y = make_circles(n_samples=n_samples, noise=noise, factor=0.5, random_state=random_seed)
        feature_names = ["feature_0", "feature_1"]

    elif name == "iris":
        iris = load_iris()
        X_full, y_full = iris.data, iris.target
        feature_names_full = list(iris.feature_names)

        # Apply feature selection if requested
        if feature_indices is not None:
            fi = [i for i in feature_indices if 0 <= i < X_full.shape[1]]
        else:
            fi = list(range(min(n_features, X_full.shape[1])))

        X = X_full[:, fi]
        feature_names = [feature_names_full[i] for i in fi]
        y = y_full

        # Sub-sample if requested
        if n_samples < len(X):
            idx = rng.choice(len(X), size=n_samples, replace=False)
            X, y = X[idx], y[idx]

    elif name == "breast_cancer":
        bc = load_breast_cancer()
        X_full, y_full = bc.data, bc.target
        feature_names_full = list(bc.feature_names)

        # Feature selection is essential for quantum experiments (limited qubits)
        if feature_indices is not None:
            fi = [i for i in feature_indices if 0 <= i < X_full.shape[1]]
        else:
            # Default: use first n_features features (mean measurements)
            fi = list(range(min(n_features, X_full.shape[1])))

        X = X_full[:, fi]
        feature_names = [feature_names_full[i] for i in fi]
        y = y_full

        if n_samples < len(X):
            idx = rng.choice(len(X), size=n_samples, replace=False)
            X, y = X[idx], y[idx]

    else:
        raise ValueError(f"Unknown dataset: {name}. Available: {list(AVAILABLE_DATASETS.keys())}")

    return X, y, feature_names


def prepare_data(
    X: np.ndarray,
    y: np.ndarray,
    test_size: float = 0.2,
    random_seed: int = 42,
    target_n_features: Optional[int] = None,
    scaling: str = "standard",
) -> Dict[str, Any]:
    """
    Split data and apply preprocessing. Scaler is fit on training data only.

    Parameters
    ----------
    X : ndarray
    y : ndarray
    test_size : float
    random_seed : int
    target_n_features : int, optional
        If set, truncate features to this many (for quantum experiments).
    scaling : str
        'standard' for StandardScaler, 'minmax' for MinMaxScaler, 'none'.

    Returns
    -------
    dict with X_train, X_test, y_train, y_test, scaler, label_encoder.
    """
    # Feature truncation for quantum compatibility
    if target_n_features is not None and X.shape[1] > target_n_features:
        X = X[:, :target_n_features]

    # Encode labels
    le = LabelEncoder()
    y_encoded = le.fit_transform(y)

    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=test_size, random_state=random_seed, stratify=y_encoded
    )

    # Scale — fit on training data only
    if scaling == "standard":
        scaler = StandardScaler()
    elif scaling == "minmax":
        scaler = MinMaxScaler(feature_range=(-np.pi, np.pi))
    else:
        scaler = None

    if scaler is not None:
        X_train = scaler.fit_transform(X_train)
        X_test = scaler.transform(X_test)

    return {
        "X_train": X_train,
        "X_test": X_test,
        "y_train": y_train,
        "y_test": y_test,
        "scaler": scaler,
        "label_encoder": le,
        "n_train": len(X_train),
        "n_test": len(X_test),
        "n_features": X_train.shape[1],
        "classes": le.classes_.tolist(),
    }


def get_dataset_info(
    name: str,
    n_samples: int = 100,
    n_features: int = 2,
    noise: float = 0.1,
    random_seed: int = 42,
) -> Dict[str, Any]:
    """
    Return dataset metadata and preview rows.
    """
    X, y, feature_names = load_dataset(
        name=name,
        n_samples=n_samples,
        n_features=n_features,
        noise=noise,
        random_seed=random_seed,
    )

    # Class distribution
    unique, counts = np.unique(y, return_counts=True)
    class_dist = {str(int(k)): int(v) for k, v in zip(unique, counts)}

    # Sample rows as list of dicts
    df = pd.DataFrame(X, columns=feature_names)
    df["target"] = y
    sample_rows = df.head(10).to_dict(orient="records")

    # Basic statistics per feature
    stats = {}
    for i, fname in enumerate(feature_names):
        col = X[:, i]
        stats[fname] = {
            "mean": float(np.mean(col)),
            "std": float(np.std(col)),
            "min": float(np.min(col)),
            "max": float(np.max(col)),
        }

    return {
        "name": name,
        "n_samples": len(X),
        "n_features": X.shape[1],
        "n_classes": len(unique),
        "class_distribution": class_dist,
        "feature_names": feature_names,
        "sample_rows": sample_rows,
        "missing_values": int(np.sum(np.isnan(X))),
        "statistics": stats,
    }
