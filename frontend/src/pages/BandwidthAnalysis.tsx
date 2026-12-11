import { useState } from 'react'
import { Activity, Play, RefreshCw } from 'lucide-react'
import { startBandwidthAnalysis, getExperiment } from '../services/api'
import type { Experiment, BandwidthResult } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { usePolling } from '../hooks/usePolling'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  CartesianGrid, ReferenceLine
} from 'recharts'

const DEFAULT_SCALING = [0.5, 1.0, 2.0]

export default function BandwidthAnalysis() {
  const [dataset, setDataset] = useState('two_moons')
  const [nSamples, setNSamples] = useState(30)
  const [nQubits, setNQubits] = useState(2)
  const [depth, setDepth] = useState(1)
  const [featureMap, setFeatureMap] = useState('ZZFeatureMap')
  const [scalingText, setScalingText] = useState(DEFAULT_SCALING.join(', '))
  const [includeClassical, setIncludeClassical] = useState(true)
  const [running, setRunning] = useState(false)
  const [experiment, setExperiment] = useState<Experiment | null>(null)
  const [fullResults, setFullResults] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const shouldPoll = experiment?.status === 'pending' || experiment?.status === 'running'

  usePolling(async () => {
    if (!experiment) return
    try {
      const updated = await getExperiment(experiment.id)
      setExperiment(updated)
      if (updated.status === 'completed' && updated.results_json) {
        setFullResults(JSON.parse(updated.results_json))
      }
    } catch {}
  }, 3000, shouldPoll)

  const handleRun = async () => {
    setError(null)
    setFullResults(null)
    setRunning(true)
    try {
      const scalingValues = scalingText
        .split(',')
        .map(s => parseFloat(s.trim()))
        .filter(v => !isNaN(v) && v > 0)

      if (scalingValues.length === 0) throw new Error('Enter at least one valid scaling value')

      const response = await startBandwidthAnalysis({
        dataset_config: { name: dataset, n_samples: nSamples, n_features: nQubits, noise: 0.1, test_size: 0.2, random_seed: 42 },
        quantum_config: { n_qubits: nQubits, circuit_depth: depth, input_scaling: 1.0, feature_map_type: featureMap },
        scaling_values: scalingValues,
        include_classical_comparison: includeClassical,
      })
      // Poll the experiment
      const exp = await getExperiment(response.experiment_id)
      setExperiment(exp)
    } catch (e: unknown) {
      setError((e as Error).message)
    } finally {
      setRunning(false)
    }
  }

  const qResults: BandwidthResult[] = fullResults
    ? (fullResults.quantum_results as BandwidthResult[]).filter(r => r.status === 'success')
    : []

  const classicalResult = fullResults
    ? (fullResults.classical_result as { metrics: { accuracy: number; f1_score: number }; config: Record<string, unknown> } | null)
    : null

  const chartData = qResults.map(r => ({
    alpha: r.input_scaling,
    accuracy: parseFloat((r.metrics.accuracy * 100).toFixed(2)),
    f1: parseFloat(r.metrics.f1_score.toFixed(4)),
    variance: parseFloat(r.kernel_statistics.off_diag_variance.toFixed(8)),
    eff_rank: r.kernel_statistics.effective_rank ? parseFloat(r.kernel_statistics.effective_rank.toFixed(4)) : null,
  }))

  const classicalAcc = classicalResult ? classicalResult.metrics.accuracy * 100 : null

  const tooltipStyle = {
    contentStyle: { background: '#172238', border: '1px solid rgba(139,124,255,0.2)', borderRadius: 8, fontSize: 12 },
    labelStyle: { color: '#F4F6FC' },
  }

  return (
    <div className="page-container">
      <PageHeader
        title="Bandwidth & Input Scaling Analysis"
        subtitle="Sweep input scaling α to investigate its effect on quantum kernel similarity and classification performance"
        icon={<Activity size={20} />}
      />

      <div className="card p-4 mb-6 bg-navy-900/60 border-violet/15">
        <p className="text-xs font-mono text-text-secondary leading-relaxed">
          Input scaling α modifies the encoded angle: x → α·x. A larger α spreads encoded states further apart,
          potentially increasing kernel discriminability but also affecting concentration.
          <strong className="text-text-primary"> Note:</strong> Quantum input scaling and classical RBF gamma are
          fundamentally different parameters and are not directly comparable.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Config */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Configuration</h3>
            <div className="space-y-4">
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
                <input type="range" min={20} max={150} step={10} value={nSamples}
                  onChange={e => setNSamples(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Qubits: {nQubits}</label>
                <input type="range" min={1} max={5} value={nQubits}
                  onChange={e => setNQubits(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Circuit Depth: {depth}</label>
                <input type="range" min={1} max={4} value={depth}
                  onChange={e => setDepth(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Feature Map</label>
                <select className="select-field" value={featureMap} onChange={e => setFeatureMap(e.target.value)}>
                  {['ZZFeatureMap', 'ZFeatureMap', 'PauliFeatureMap'].map(fm => (
                    <option key={fm} value={fm}>{fm}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Scaling Values (comma-separated)</label>
                <input className="input-field font-mono text-xs"
                  value={scalingText} onChange={e => setScalingText(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={includeClassical} onChange={e => setIncludeClassical(e.target.checked)}
                  className="accent-violet" />
                <span className="text-sm text-text-secondary">Include RBF SVM baseline</span>
              </label>
            </div>
          </div>

          <button onClick={handleRun} disabled={running || shouldPoll} className="btn-primary w-full justify-center py-3">
            {shouldPoll ? <><RefreshCw size={15} className="animate-spin" /> Running…</> : <><Play size={15} /> Run Analysis</>}
          </button>

          {error && <div className="card p-3 border-red-500/20 bg-red-500/5 text-red-400 text-xs">{error}</div>}

          {experiment && (
            <div className="card p-3 flex items-center justify-between">
              <span className="text-xs text-text-muted font-mono">#{experiment.id}</span>
              <StatusBadge status={experiment.status} />
            </div>
          )}
        </div>

        {/* Charts */}
        <div className="lg:col-span-3 space-y-5">
          {shouldPoll && (
            <div className="card p-10 flex flex-col items-center gap-3">
              <RefreshCw size={32} className="text-violet animate-spin" />
              <p className="text-sm text-text-secondary">Running bandwidth sweep across {scalingText.split(',').length} scaling values…</p>
            </div>
          )}

          {qResults.length > 0 && (
            <>
              {/* Accuracy chart */}
              <div className="card p-5">
                <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">
                  Input Scaling vs Accuracy
                </h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                    <XAxis dataKey="alpha" label={{ value: 'α (input scaling)', position: 'insideBottom', offset: -4, fill: '#A7B2C8', fontSize: 11 }}
                      tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#A7B2C8', fontSize: 11 }}
                      label={{ value: 'Accuracy (%)', angle: -90, position: 'insideLeft', fill: '#A7B2C8', fontSize: 11 }} />
                    <Tooltip {...tooltipStyle} />
                    <Legend iconSize={12} wrapperStyle={{ fontSize: 12, color: '#A7B2C8' }} />
                    <Line type="monotone" dataKey="accuracy" stroke="#8B7CFF" strokeWidth={2} dot={{ r: 4, fill: '#8B7CFF' }} name="Quantum Acc (%)" />
                    {classicalAcc != null && (
                      <ReferenceLine y={classicalAcc} stroke="#42C99A" strokeDasharray="6 3"
                        label={{ value: `RBF SVM: ${classicalAcc.toFixed(1)}%`, fill: '#42C99A', fontSize: 10 }} />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Variance chart */}
              <div className="card p-5">
                <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">
                  Input Scaling vs Kernel Off-Diagonal Variance
                </h3>
                <p className="text-xs text-text-muted mb-3">
                  Higher variance indicates kernel values are more spread — potentially more discriminative.
                  Very low variance suggests concentration (kernel values converging to a constant).
                </p>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                    <XAxis dataKey="alpha" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                    <Tooltip {...tooltipStyle} />
                    <Line type="monotone" dataKey="variance" stroke="#43D9E6" strokeWidth={2} dot={{ r: 4, fill: '#43D9E6' }} name="Off-diag Variance" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* F1 + eff rank */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">F1 Score vs α</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                      <XAxis dataKey="alpha" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis domain={[0, 1]} tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip {...tooltipStyle} />
                      <Line type="monotone" dataKey="f1" stroke="#F0B65A" strokeWidth={2} dot={{ r: 4 }} name="F1 Score" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Effective Rank vs α</h3>
                  <p className="text-xs text-text-muted mb-2">Effective rank = exp(H(λ)) where H is Shannon entropy of normalised eigenspectrum</p>
                  <ResponsiveContainer width="100%" height={170}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                      <XAxis dataKey="alpha" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip {...tooltipStyle} />
                      <Line type="monotone" dataKey="eff_rank" stroke="#42C99A" strokeWidth={2} dot={{ r: 4 }} name="Eff. Rank" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Results table */}
              <div className="card">
                <div className="px-5 py-4 border-b border-border">
                  <h3 className="text-sm font-medium text-text-primary">Detailed Results by Input Scaling</h3>
                </div>
                <div className="table-wrapper rounded-none border-0">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>α</th>
                        <th>Accuracy</th>
                        <th>F1</th>
                        <th>Off-diag Variance</th>
                        <th>Eff. Rank</th>
                        <th>Train Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {qResults.map(r => (
                        <tr key={r.input_scaling}>
                          <td className="font-mono text-violet">{r.input_scaling}</td>
                          <td className="font-mono text-success">{(r.metrics.accuracy * 100).toFixed(2)}%</td>
                          <td className="font-mono">{r.metrics.f1_score.toFixed(4)}</td>
                          <td className="font-mono text-cyan-accent">{r.kernel_statistics.off_diag_variance.toFixed(8)}</td>
                          <td className="font-mono">{r.kernel_statistics.effective_rank?.toFixed(4) ?? '—'}</td>
                          <td className="font-mono text-text-muted">{r.metrics.training_time.toFixed(3)}s</td>
                        </tr>
                      ))}
                      {classicalResult && (
                        <tr className="bg-success/5">
                          <td className="font-mono text-success">RBF SVM</td>
                          <td className="font-mono text-success">{(classicalResult.metrics.accuracy * 100).toFixed(2)}%</td>
                          <td className="font-mono text-success">{classicalResult.metrics.f1_score.toFixed(4)}</td>
                          <td className="text-text-muted text-xs">N/A (classical)</td>
                          <td className="text-text-muted text-xs">N/A</td>
                          <td className="text-text-muted text-xs">CV-tuned</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
