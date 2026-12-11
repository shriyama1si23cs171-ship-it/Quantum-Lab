import { useState } from 'react'
import { Microscope, Play, RefreshCw } from 'lucide-react'
import { createExperiment, getExperiment } from '../services/api'
import type { Experiment } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { usePolling } from '../hooks/usePolling'

export default function ClassicalBaselines() {
  const [dataset, setDataset] = useState('two_moons')
  const [nSamples, setNSamples] = useState(100)
  const [nFeatures, setNFeatures] = useState(2)
  const [noise, setNoise] = useState(0.1)
  const [kernel, setKernel] = useState<'linear' | 'rbf'>('rbf')
  const [autoTune, setAutoTune] = useState(true)
  const [manualC, setManualC] = useState('1.0')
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
        name: expName || `${kernel.toUpperCase()} SVM — ${dataset}`,
        model_type: kernel === 'linear' ? 'linear_svm' : 'rbf_svm',
        dataset_config: {
          name: dataset,
          n_samples: nSamples,
          n_features: nFeatures,
          noise,
          test_size: 0.2,
          random_seed: 42,
        },
        classical_config: {
          kernel,
          C: autoTune ? 1.0 : parseFloat(manualC) || 1.0,
          gamma: 'scale',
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
  const cfg = results ? (results as Record<string, unknown>).classical_config as Record<string, unknown> : null
  const cm: number[][] | undefined = metrics?.confusion_matrix as number[][] | undefined

  return (
    <div className="page-container">
      <PageHeader
        title="Classical ML Baselines"
        subtitle="Linear SVM and RBF SVM with cross-validated hyperparameter tuning on training data only"
        icon={<Microscope size={20} />}
      />

      <div className="card p-4 mb-6 bg-navy-900/60">
        <p className="text-xs font-mono text-text-secondary leading-relaxed">
          Classical models provide a performance reference for fair comparison with quantum kernels.
          Hyperparameters are selected via 5-fold cross-validation on training data only.
          <strong className="text-text-primary"> Test data is never used for model selection.</strong>
          RBF gamma and quantum input scaling are not the same parameter.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Configuration</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Experiment Name</label>
                <input className="input-field" value={expName} onChange={e => setExpName(e.target.value)} placeholder="Auto-generated" />
              </div>
              <div>
                <label className="label">Dataset</label>
                <select className="select-field" value={dataset} onChange={e => setDataset(e.target.value)}>
                  {['two_moons', 'circles', 'iris', 'breast_cancer'].map(d => (
                    <option key={d} value={d}>{d.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Samples: {nSamples}</label>
                <input type="range" min={20} max={400} step={10} value={nSamples}
                  onChange={e => setNSamples(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Features: {nFeatures}</label>
                <input type="range" min={2} max={10} value={nFeatures}
                  onChange={e => setNFeatures(+e.target.value)} className="w-full accent-violet"
                  disabled={dataset === 'two_moons' || dataset === 'circles'} />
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
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Model Configuration</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Kernel Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['linear', 'rbf'] as const).map(k => (
                    <button key={k} onClick={() => setKernel(k)}
                      className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                        kernel === k ? 'bg-violet/15 border-violet/30 text-violet' : 'bg-navy-900 border-border text-text-secondary hover:border-violet/20'
                      }`}>
                      {k.toUpperCase()} SVM
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={autoTune} onChange={e => setAutoTune(e.target.checked)} className="accent-violet" />
                <span className="text-sm text-text-secondary">Auto-tune C via CV (recommended)</span>
              </label>

              {!autoTune && (
                <div>
                  <label className="label">Manual C value</label>
                  <input className="input-field font-mono" value={manualC} onChange={e => setManualC(e.target.value)} />
                </div>
              )}
            </div>
          </div>

          <button onClick={handleRun} disabled={running || shouldPoll} className="btn-primary w-full justify-center py-3">
            {shouldPoll ? <><RefreshCw size={15} className="animate-spin" /> Training…</> : <><Play size={15} /> Run Baseline</>}
          </button>

          {error && <div className="card p-3 border-red-500/20 bg-red-500/5 text-red-400 text-xs">{error}</div>}
          {experiment && (
            <div className="card p-3 flex items-center justify-between">
              <span className="text-xs font-mono text-text-muted">#{experiment.id}</span>
              <StatusBadge status={experiment.status} />
            </div>
          )}
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-5">
          {shouldPoll && (
            <div className="card p-10 flex flex-col items-center gap-3">
              <RefreshCw size={28} className="text-success animate-spin" />
              <p className="text-sm text-text-secondary">Training {kernel.toUpperCase()} SVM…</p>
            </div>
          )}

          {cfg && (
            <div className="card p-5">
              <h3 className="text-sm font-heading font-semibold text-text-primary mb-3">Model Configuration Used</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(cfg).map(([k, v]) => (
                  <span key={k} className="badge-muted font-mono">
                    {k}: {String(v)}
                  </span>
                ))}
                {autoTune && <span className="badge-violet">Hyperparameters CV-tuned</span>}
              </div>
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

              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Train Time', value: (metrics.training_time as number).toFixed(4) + 's' },
                  { label: 'Predict Time', value: (metrics.prediction_time as number).toFixed(4) + 's' },
                  { label: 'Correct / Total', value: `${metrics.n_correct} / ${metrics.n_total}` },
                ].map(m => (
                  <div key={m.label} className="card p-4">
                    <p className="metric-label">{m.label}</p>
                    <p className="metric-value text-text-primary font-mono text-base">{m.value}</p>
                  </div>
                ))}
              </div>

              {/* Confusion matrix */}
              {cm && (
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Confusion Matrix</h3>
                  <div className="overflow-x-auto">
                    <table className="text-center text-sm font-mono mx-auto">
                      <thead>
                        <tr>
                          <th className="p-2 text-xs text-text-muted">Pred →</th>
                          {cm[0].map((_, j) => (
                            <th key={j} className="p-2 text-xs text-cyan-accent">Class {j}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cm.map((row, i) => (
                          <tr key={i}>
                            <td className="p-2 text-xs text-violet">True {i}</td>
                            {row.map((val, j) => (
                              <td key={j} className={`p-3 rounded ${i === j ? 'bg-success/20 text-success' : 'bg-navy-700 text-text-secondary'}`}>
                                {val}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
