"""
Classical SVM baseline models.

Provides Linear SVM and RBF SVM with cross-validated hyperparameter tuning.
All hyperparameter selection uses training data only.
"""

import time
import numpy as np
from typing import Tuple, Dict, Any, Optional
from sklearn.svm import SVC
from sklearn.model_selection import GridSearchCV, cross_val_score
from sklearn.preprocessing import LabelEncoder
import logging

logger = logging.getLogger(__name__)


def train_linear_svm(
    X_train: np.ndarray,
    y_train: np.ndarray,
    C: Optional[float] = None,
    random_state: int = 42,
) -> Tuple[SVC, float, Dict[str, Any]]:
    """
    Train a Linear SVM. If C is None, select via 5-fold CV on training data.

    Returns (model, training_time, config_used).
    """
    if C is None:
        C_grid = [0.01, 0.1, 1.0, 10.0, 100.0]
        best_c, best_score = 1.0, -1.0
        for c_val in C_grid:
            model_cv = SVC(kernel="linear", C=c_val, random_state=random_state)
            scores = cross_val_score(model_cv, X_train, y_train, cv=min(5, len(np.unique(y_train)) * 2), scoring="accuracy")
            if scores.mean() > best_score:
                best_score = scores.mean()
                best_c = c_val
        C = best_c
        logger.info(f"Linear SVM selected C={C} via CV (score={best_score:.4f})")

    model = SVC(kernel="linear", C=C, random_state=random_state, probability=False)
    start = time.time()
    model.fit(X_train, y_train)
    training_time = time.time() - start

    config = {"kernel": "linear", "C": C}
    return model, training_time, config


def train_rbf_svm(
    X_train: np.ndarray,
    y_train: np.ndarray,
    C: Optional[float] = None,
    gamma: Optional[str] = None,
    random_state: int = 42,
) -> Tuple[SVC, float, Dict[str, Any]]:
    """
    Train an RBF SVM. If C/gamma are None, select via 5-fold CV on training data.

    Note: RBF gamma is a classical bandwidth parameter. It is NOT the same
    as quantum kernel input scaling (alpha). They control fundamentally
    different mathematical objects.
    """
    if C is None or gamma is None:
        param_grid = {
            "C": [0.1, 1.0, 10.0, 100.0],
            "gamma": ["scale", "auto", 0.01, 0.1, 1.0],
        }
        best_params = {"C": 1.0, "gamma": "scale"}
        best_score = -1.0

        for c_val in param_grid["C"]:
            for g_val in param_grid["gamma"]:
                model_cv = SVC(kernel="rbf", C=c_val, gamma=g_val, random_state=random_state)
                try:
                    scores = cross_val_score(
                        model_cv, X_train, y_train,
                        cv=min(5, len(np.unique(y_train)) * 2),
                        scoring="accuracy"
                    )
                    if scores.mean() > best_score:
                        best_score = scores.mean()
                        best_params = {"C": c_val, "gamma": g_val}
                except Exception:
                    continue

        C = best_params["C"]
        gamma = best_params["gamma"]
        logger.info(f"RBF SVM selected C={C}, gamma={gamma} via CV (score={best_score:.4f})")

    model = SVC(kernel="rbf", C=C, gamma=gamma, random_state=random_state, probability=False)
    start = time.time()
    model.fit(X_train, y_train)
    training_time = time.time() - start

    config = {"kernel": "rbf", "C": C, "gamma": str(gamma)}
    return model, training_time, config


def predict_model(
    model: SVC,
    X_test: np.ndarray,
) -> Tuple[np.ndarray, float]:
    """Run predictions and return (y_pred, prediction_time)."""
    start = time.time()
    y_pred = model.predict(X_test)
    pred_time = time.time() - start
    return y_pred, pred_time
