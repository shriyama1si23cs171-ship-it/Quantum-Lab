# Known Limitations

## Simulation Limitations

1. **Exponential scaling**: Statevector simulation requires 2^n complex amplitudes. Experiments with more than 8 qubits will be very slow or run out of memory.

2. **No noise model**: Exact statevector simulation does not include gate errors, decoherence, or measurement noise present in real hardware.

3. **Not real quantum hardware**: All experiments run on a classical computer simulating quantum circuits. Results reflect ideal quantum behaviour.

## Dataset Limitations

4. **Feature dimension constraint**: Quantum feature maps require exactly n_qubits features. High-dimensional datasets are truncated to the first n_qubits features. For fair comparison, feature selection should be justified scientifically.

5. **Sample size**: Large datasets make kernel matrix computation slow (O(n²) kernel evaluations). Experiments are limited to 500 samples by default.

## Model Limitations

6. **Concentration may not be observed**: Kernel concentration is a hypothesis. Whether it occurs depends on the specific feature map, data distribution, and configuration. The platform reports results objectively.

7. **No quantum advantage guarantee**: This platform does not demonstrate quantum advantage. Performance depends on problem structure, dataset, and hyperparameter configuration.

## Comparison Fairness

8. **Identical preprocessing**: All models use identical train/test splits and identical StandardScaler fitted on training data only. This ensures fair comparison.

9. **CV-tuned classical hyperparameters**: RBF and Linear SVM hyperparameters are selected via 5-fold cross-validation. The quantum SVM uses a fixed C=1.0 by default; for fair comparison the same CV process should be applied.

## Software Limitations

10. **Background task limitations**: Long experiments run as FastAPI background tasks. The server must remain running for the experiment to complete. Interrupting the server cancels running experiments.

11. **SQLite concurrency**: SQLite has limited concurrent write support. For production use, replace with PostgreSQL.
