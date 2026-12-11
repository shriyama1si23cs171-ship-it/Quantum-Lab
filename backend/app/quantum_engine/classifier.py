"""
Quantum SVM classifier using precomputed quantum kernel matrices.

We use sklearn's SVC with precomputed kernel for reliability.
This avoids any version incompatibilities with Qiskit's QSVC wrapper.
"""

import time
import numpy as np
from typing import Tuple, Dict, Any
from sklearn.svm import SVC
from sklearn.preprocessing import LabelEncoder


def train_quantum_svm(
    K_train: np.ndarray,
    y_train: np.ndarray,
    C: float = 1.0,
    random_state: int = 42,
) -> Tuple[SVC, float, LabelEncoder]:
    """
    Train SVC using precomputed quantum kernel matrix.

    Parameters
    ----------
    K_train : ndarray (n_train, n_train)
        Precomputed training kernel matrix.
    y_train : array-like (n_train,)
        Training labels.
    C : float
        SVM regularization parameter.
    random_state : int
        Random seed.

    Returns
    -------
    model : SVC
        Trained classifier.
    training_time : float
        Wall-clock training time in seconds.
    label_encoder : LabelEncoder
        Fitted label encoder.
    """
    le = LabelEncoder()
    y_encoded = le.fit_transform(y_train)

    model = SVC(kernel="precomputed", C=C, random_state=random_state)

    start = time.time()
    model.fit(K_train, y_encoded)
    training_time = time.time() - start

    return model, training_time, le


def predict_quantum_svm(
    model: SVC,
    K_test: np.ndarray,
    label_encoder: LabelEncoder,
) -> Tuple[np.ndarray, float]:
    """
    Make predictions using precomputed test kernel matrix.

    Parameters
    ----------
    model : SVC
        Trained SVC with precomputed kernel.
    K_test : ndarray (n_test, n_train)
        Test-to-train kernel matrix.
    label_encoder : LabelEncoder
        To decode predicted labels.

    Returns
    -------
    y_pred : ndarray
        Predicted class labels.
    prediction_time : float
        Wall-clock prediction time in seconds.
    """
    start = time.time()
    y_pred_encoded = model.predict(K_test)
    prediction_time = time.time() - start

    y_pred = label_encoder.inverse_transform(y_pred_encoded)
    return y_pred, prediction_time
