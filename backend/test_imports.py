"""Quick import verification for quantum engine compatibility."""
import sys

results = {}

try:
    import qiskit
    results['qiskit'] = qiskit.__version__
except Exception as e:
    results['qiskit'] = f'ERROR: {e}'

try:
    from qiskit.primitives import StatevectorSampler
    results['StatevectorSampler'] = 'OK (qiskit.primitives)'
except Exception as e:
    results['StatevectorSampler'] = f'ERROR: {e}'
    # Try fallback
    try:
        from qiskit.primitives import Sampler
        results['StatevectorSampler_fallback'] = 'Found Sampler fallback'
    except Exception as e2:
        results['StatevectorSampler_fallback'] = str(e2)

try:
    from qiskit_algorithms.state_fidelities import ComputeUncompute
    results['ComputeUncompute'] = 'OK (qiskit_algorithms)'
except Exception as e:
    results['ComputeUncompute'] = f'ERROR: {e}'

try:
    from qiskit_machine_learning.kernels import FidelityQuantumKernel
    results['FidelityQuantumKernel'] = 'OK'
except Exception as e:
    results['FidelityQuantumKernel'] = f'ERROR: {e}'

try:
    from qiskit.circuit.library import ZZFeatureMap, ZFeatureMap
    results['ZZFeatureMap'] = 'OK'
    results['ZFeatureMap'] = 'OK'
except Exception as e:
    results['ZZFeatureMap'] = f'ERROR: {e}'

for k, v in results.items():
    print(f"{k}: {v}")
