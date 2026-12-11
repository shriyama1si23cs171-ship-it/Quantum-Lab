import { useState } from 'react'
import { Atom, Play, RefreshCw } from 'lucide-react'
import { createExperiment, getExperiment } from '../services/api'
import type { Experiment } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import KernelHeatmap from '../components/KernelHeatmap'
import { usePolling } from '../hooks/usePolling'

const FEATURE_MAPS = ['ZZFeatureMap', 'ZFeatureMap', 'PauliFeatureMap']
const DATASETS = ['two_moons', 'circles', 'iris', 'breast_cancer']

export default function QuantumKernel() {
  const [dataset, setDataset] = useState('two_moons')
  const [nSamples, setNSamples] = useState(30)
  const [noise, setNoise] = useState(0.1)
  const [nQubits, setNQubits] = useState(2)
  const [depth, setDepth] = useState(1)
  const [scaling, setScaling] = useState(1.0)
  const [featureMap, setFeatureMap] = useState('ZZFeatureMap')
  const [expName, setExpName] = useState('')
  const [running, setRunning] = useState(false)
  const [experiment, setExperiment] = useState<Experiment | null>(null)
  const [results, setResults] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const shouldPoll = experiment?.status === 'pending' || experiment?.status === 'running'

  usePolling(async () => {
    if (!experiment) return
    try {
      const updated = await getExperiment(experiment.id)
      setExperiment(updated)
      if (updated.status === 'completed' && updated.results_json) {
        setResults(JSON.parse(updated.results_json))
      }
    } catch {}
  }, 2000, shouldPoll)

  const handleRun = async () => {
    setError(null)
    setResults(null)
    setRunning(true)
    try {
      const exp = await createExperiment({
        name: expName || `Quantum Kernel — ${dataset} — ${nQubits}q d${depth} α${scaling}`,
        model_type: 'quantum_kernel',
        dataset_config: {
          name: dataset,
          n_samples: nSamples,
          n_features: nQubits,
          noise,
          test_size: 0.2,
          random_seed: 42,
        },
        quantum_config: {
          n_qubits: nQubits,
          circuit_depth: depth,
          input_scaling: scaling,
          feature_map_type: featureMap,
        },
      })
      setExperiment(exp)
    } catch (e: unknown) {
      setError((e as Error).message)
    } finally {
      setRunning(false)
    }
  }

  const metrics = results ? (results as Record<string, unknown>).metrics as Record<string, unknown> : null
  const ks = results ? (results as Record<string, unknown>).kernel_statistics as Record<string, unknown> : null
  const kMatrix = results ? (results as Record<string, unknown>).kernel_matrix_train as number[][] : null

  return (
    <div className="page-container">
      <PageHeader
        title="Quantum Kernel Experiment"
        subtitle="Fidelity-based kernel: K(x,z) = |⟨φ(x)|φ(z)⟩|² using Qiskit ZZFeatureMap"
        icon={<Atom size={20} />}
      />

      {/* Math note */}
      <div className="card p-4 mb-6 bg-navy-900/60 border-violet/15">
        <p className="text-xs font-mono text-text-secondary leading-relaxed">
          Quantum feature map: |φ(x)⟩ = U(x)|0⟩ &nbsp;·&nbsp;
          Kernel: K(x,z) = |⟨φ(x)|φ(z)⟩|² &nbsp;·&nbsp;
          Input encoding: x → α·x (alpha = input_scaling) &nbsp;·&nbsp;
          Simulator: Qiskit StatevectorSampler (exact, noiseless)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config */}
        <div className="space-y-5">
          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Experiment Setup</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Experiment Name (optional)</label>
                <input className="input-field" value={expName} onChange={e => setExpName(e.target.value)}
                  placeholder="Auto-generated if blank" />
              </div>
              <div>
                <label className="label">Dataset</label>
                <select className="select-field" value={dataset} onChange={e => setDataset(e.target.value)}>
                  {DATASETS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Samples: {nSamples}</label>
                <input type="range" min={20} max={200} step={10} value={nSamples}
                  onChange={e => setNSamples(+e.target.value)} className="w-full accent-violet" />
              </div>
              {(dataset === 'two_moons' || dataset === 'circles') && (
                <div>
                  <label className="label">Noise: {noise.toFixed(2)}</label>
                  <input type="range" min={0} max={0.5} step={0.01} value={noise}
                    onChange={e => setNoise(+e.target.value)} className="w-full accent-violet" />
                </div>
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Quantum Configuration</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Feature Map</label>
                <select className="select-field" value={featureMap} onChange={e => setFeatureMap(e.target.value)}>
                  {FEATURE_MAPS.map(fm => <option key={fm} value={fm}>{fm}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Qubits (= feature dimension): {nQubits}</label>
                <input type="range" min={1} max={6} value={nQubits}
                  onChange={e => setNQubits(+e.target.value)} className="w-full accent-violet" />
                <p className="text-xs text-text-muted mt-1">Dataset features will be truncated to match</p>
              </div>
              <div>
                <label className="label">Circuit Depth (reps): {depth}</label>
                <input type="range" min={1} max={5} value={depth}
                  onChange={e => setDepth(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Input Scaling (α): {scaling.toFixed(2)}</label>
                <input type="range" min={0.1} max={5.0} step={0.1} value={scaling}
                  onChange={e => setScaling(+e.target.value)} className="w-full accent-violet" />
                <p className="text-xs text-text-muted mt-1">Scales encoded angles: x → α·x</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleRun}
            disabled={running || shouldPoll}
            className="btn-primary w-full justify-center py-3"
          >
            {shouldPoll ? (
              <><RefreshCw size={15} className="animate-spin" /> Running…</>
            ) : (
              <><Play size={15} /> Run Experiment</>
            )}
          </button>

          {error && (
            <div className="card p-3 border-red-500/20 bg-red-500/5 text-red-400 text-xs">{error}</div>
          )}
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-5">
          {experiment && (
            <div className="card p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text-primary">{experiment.name}</p>
                <p className="text-xs text-text-muted font-mono">ID #{experiment.id}</p>
              </div>
              <StatusBadge status={experiment.status} />
            </div>
          )}

          {shouldPoll && (
            <div className="card p-8 flex flex-col items-center gap-3">
              <RefreshCw size={28} className="text-violet animate-spin" />
              <p className="text-sm text-text-secondary">Computing quantum kernel matrices…</p>
              <p className="text-xs text-text-muted">This may take a minute for larger configurations</p>
            </div>
          )}

          {metrics && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Accuracy', value: (metrics.accuracy as number * 100).toFixed(2) + '%', color: 'text-success' },
                  { label: 'F1 Score', value: (metrics.f1_score as number).toFixed(4), color: 'text-violet' },
                  { label: 'Precision', value: (metrics.precision as number).toFixed(4), color: 'text-cyan-accent' },
                  { label: 'Recall', value: (metrics.recall as number).toFixed(4), color: 'text-warning' },
                ].map(m => (
                  <div key={m.label} className="card p-4">
                    <p className="metric-label">{m.label}</p>
                    <p className={`metric-value ${m.color}`}>{m.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Train Time', value: (metrics.training_time as number).toFixed(3) + 's' },
                  { label: 'Predict Time', value: (metrics.prediction_time as number).toFixed(3) + 's' },
                  { label: 'Correct / Total', value: `${metrics.n_correct} / ${metrics.n_total}` },
                ].map(m => (
                  <div key={m.label} className="card p-4">
                    <p className="metric-label">{m.label}</p>
                    <p className="metric-value text-text-primary font-mono text-base">{m.value}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {ks && (
            <div className="card p-5">
              <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Kernel Statistics</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Off-diag Mean', value: (ks.off_diag_mean as number).toFixed(6) },
                  { label: 'Off-diag Variance', value: (ks.off_diag_variance as number).toFixed(8) },
                  { label: 'Off-diag Std', value: (ks.off_diag_std as number).toFixed(6) },
                  { label: 'Effective Rank', value: ks.effective_rank != null ? (ks.effective_rank as number).toFixed(4) : 'N/A' },
                  { label: 'Max Eigenvalue', value: (ks.max_eigenvalue as number).toFixed(4) },
                  { label: 'Positive Eigenvalues', value: String(ks.n_positive_eigenvalues) },
                ].map(m => (
                  <div key={m.label} className="bg-navy-900 rounded-lg p-3">
                    <p className="text-xs text-text-muted mb-1">{m.label}</p>
                    <p className="font-mono text-sm text-text-primary">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {kMatrix && kMatrix.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">
                Training Kernel Matrix K(X_train, X_train)
              </h3>
              <KernelHeatmap matrix={kMatrix.slice(0, 30).map(r => r.slice(0, 30))} size={300} />
              {kMatrix.length > 30 && (
                <p className="text-xs text-text-muted mt-2">Showing first 30×30 entries of {kMatrix.length}×{kMatrix.length} matrix</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
