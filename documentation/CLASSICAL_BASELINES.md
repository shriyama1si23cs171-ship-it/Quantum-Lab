# Classical Machine Learning Baselines

## Purpose

Classical SVM baselines provide a performance reference for fair comparison
with quantum kernel SVMs. The goal is not to claim that classical models are
"better" in general — it is to establish an honest baseline under identical
experimental conditions.

## Models

### Linear SVM

```python
SVC(kernel="linear", C=C_best)
```

Separates classes with a linear decision boundary in feature space.
Appropriate when classes are linearly separable after standardisation.
Parameter C controls the margin width.

### RBF SVM (Radial Basis Function)

```python
SVC(kernel="rbf", C=C_best, gamma=gamma_best)
```

Implicitly maps data to an infinite-dimensional Hilbert space via the
Gaussian kernel:
```
K_RBF(x, z) = exp(-γ ||x-z||²)
```

The gamma parameter controls the width of the Gaussian. A small γ produces
a wide, smooth kernel (underfitting risk); large γ produces a narrow,
peaked kernel (overfitting risk).

**Note**: RBF gamma and quantum input scaling α are not the same parameter.
They control fundamentally different mathematical transformations in
different models. Comparing their values is meaningless.

## Hyperparameter Tuning

All hyperparameters are selected via **5-fold stratified cross-validation
on the training set only**:

```
X_train → split into 5 folds
For each C, gamma:
    Train on 4 folds → predict on 1 fold
    Mean CV accuracy
Select (C*, gamma*) = argmax mean CV accuracy
Final model = SVC(C*, gamma*).fit(X_train, y_train)
```

Test data never influences hyperparameter selection.

## Evaluation

Models are evaluated on the held-out test set using:
- Accuracy, Precision, Recall, F1-score
- Confusion matrix
- Classification report (per-class metrics)
- Training and prediction wall-clock time

## Fairness Conditions

| Condition | Enforced |
|-----------|----------|
| Same dataset | ✓ |
| Same train/test split | ✓ |
| Same StandardScaler (fit on train) | ✓ |
| Hyperparameters tuned on train only | ✓ |
| Evaluation on same test set | ✓ |

## What "Better Accuracy" Does Not Mean

If the quantum kernel SVM achieves higher accuracy than the RBF SVM on a
specific dataset with specific settings, this does **not** demonstrate:
- Quantum advantage in a complexity-theoretic sense
- Generalisability to other datasets
- Practical advantage (quantum simulation is slower than classical training)

Quantum advantage requires a theoretical argument showing the problem is
hard for classical models but efficiently solvable by the quantum approach.
Classification accuracy alone is insufficient evidence.
