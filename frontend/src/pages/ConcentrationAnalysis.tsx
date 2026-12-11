import { useState } from 'react'
import { FlaskConical, Play, RefreshCw } from 'lucide-react'
import { startConcentrationAnalysis, getExperiment } from '../services/api'
import type { Experiment, ConcentrationResult } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import KernelHeatmap from '../components/KernelHeatmap'
import { usePolling } from '../hooks/usePolling'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  CartesianGrid, LineChart, Line
} from 'recharts'

export default function ConcentrationAnalysis() {
  const [dataset, setDataset] = useState('two_moons')
  const [nSamples, setNSamples] = useState(30)
  const [qubitsText, setQubitsText] = useState('2, 3')
  const [depthsText, setDepthsText] = useState('1, 2')
  const [scaling, setScaling] = useState(1.0)
  const [featureMap, setFeatureMap] = useState('ZZFeatureMap')
  const [running, setRunning] = useState(false)
  const [experiment, setExperiment] = useState<Experiment | null>(null)
  const [fullResults, setFullResults] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedMatrix, setSelectedMatrix] = useState<number[][] | null>(null)
  const [selectedTitle, setSelectedTitle] = useState('')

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
      const qubits = qubitsText.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n) && n > 0)
      const depths = depthsText.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n) && n > 0)
      if (!qubits.length || !depths.length) throw new Error('Enter valid qubit counts and depths')

      const response = await startConcentrationAnalysis({
        dataset_config: { name: dataset, n_samples: nSamples, n_features: Math.max(...qubits), noise: 0.1, test_size: 0.2, random_seed: 42 },
        qubit_counts: qubits,
        circuit_depths: depths,
        input_scaling: scaling,
        feature_map_type: featureMap,
      })
      const exp = await getExperiment(response.experiment_id)
      setExperiment(exp)
    } catch (e: unknown) {
      setError((e as Error).message)
    } finally {
      setRunning(false)
    }
  }

  const byQubits: ConcentrationResult[] = fullResults
    ? (fullResults.results_by_qubits as ConcentrationResult[]).filter(r => r.status === 'success')
    : []
  const byDepth: ConcentrationResult[] = fullResults
    ? (fullResults.results_by_depth as ConcentrationResult[]).filter(r => r.status === 'success')
    : []

  const qubitChartData = byQubits.map(r => ({
    qubits: r.n_qubits,
    variance: parseFloat(r.kernel_statistics.off_diag_variance.toFixed(8)),
    eff_rank: r.kernel_statistics.effective_rank ? parseFloat(r.kernel_statistics.effective_rank.toFixed(4)) : null,
    accuracy: parseFloat((r.metrics.accuracy * 100).toFixed(2)),
  }))

  const depthChartData = byDepth.map(r => ({
    depth: r.circuit_depth,
    variance: parseFloat(r.kernel_statistics.off_diag_variance.toFixed(8)),
    eff_rank: r.kernel_statistics.effective_rank ? parseFloat(r.kernel_statistics.effective_rank.toFixed(4)) : null,
    accuracy: parseFloat((r.metrics.accuracy * 100).toFixed(2)),
  }))

  const tooltipStyle = {
    contentStyle: { background: '#172238', border: '1px solid rgba(139,124,255,0.2)', borderRadius: 8, fontSize: 12 },
    labelStyle: { color: '#F4F6FC' },
  }

  return (
    <div className="page-container">
      <PageHeader
        title="Kernel Concentration Analysis"
        subtitle="Investigate whether quantum kernel values become concentrated as qubit count or circuit depth increases"
        icon={<FlaskConical size={20} />}
      />

      <div className="card p-4 mb-6 bg-navy-900/60 border-violet/15">
        <p className="text-xs font-mono text-text-secondary leading-relaxed">
          Concentration hypothesis: as the quantum circuit grows, all kernel values K(x,z) may converge
          toward a single constant value, reducing the kernel's ability to distinguish data points.
          This is measured through off-diagonal variance and effective rank.
          <strong className="text-text-primary"> The platform reports measured results — concentration is not assumed.</strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Configuration</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Dataset</label>
                <select className="select-field" value={dataset} onChange={e => setDataset(e.target.value)}>
                  {['two_moons', 'circles', 'iris'].map(d => (
                    <option key={d} value={d}>{d.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Samples: {nSamples}</label>
                <input type="range" min={20} max={120} step={10} value={nSamples}
                  onChange={e => setNSamples(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Qubit Counts (comma-separated)</label>
                <input className="input-field font-mono text-xs" value={qubitsText} onChange={e => setQubitsText(e.target.value)} />
                <p className="text-xs text-text-muted mt-1">Max: 6 for performance</p>
              </div>
              <div>
                <label className="label">Circuit Depths (comma-separated)</label>
                <input className="input-field font-mono text-xs" value={depthsText} onChange={e => setDepthsText(e.target.value)} />
              </div>
              <div>
                <label className="label">Input Scaling (α): {scaling.toFixed(2)}</label>
                <input type="range" min={0.1} max={3.0} step={0.1} value={scaling}
                  onChange={e => setScaling(+e.target.value)} className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Feature Map</label>
                <select className="select-field" value={featureMap} onChange={e => setFeatureMap(e.target.value)}>
                  {['ZZFeatureMap', 'ZFeatureMap', 'PauliFeatureMap'].map(fm => (
                    <option key={fm} value={fm}>{fm}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button onClick={handleRun} disabled={running || shouldPoll} className="btn-primary w-full justify-center py-3">
            {shouldPoll ? <><RefreshCw size={15} className="animate-spin" /> Running…</> : <><Play size={15} /> Run Analysis</>}
          </button>

          {error && <div className="card p-3 border-red-500/20 bg-red-500/5 text-red-400 text-xs">{error}</div>}
          {experiment && (
            <div className="card p-3 flex items-center justify-between">
              <span className="text-xs font-mono text-text-muted">#{experiment.id}</span>
              <StatusBadge status={experiment.status} />
            </div>
          )}
        </div>

        <div className="lg:col-span-3 space-y-5">
          {shouldPoll && (
            <div className="card p-10 flex flex-col items-center gap-3">
              <RefreshCw size={32} className="text-violet animate-spin" />
              <p className="text-sm text-text-secondary">Sweeping qubit counts and circuit depths…</p>
            </div>
          )}

          {(qubitChartData.length > 0 || depthChartData.length > 0) && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-1">Qubit Count vs Off-diagonal Variance</h3>
                  <p className="text-xs text-text-muted mb-3">Fixed depth = {byQubits[0]?.circuit_depth ?? '—'}</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={qubitChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                      <XAxis dataKey="qubits" tick={{ fill: '#A7B2C8', fontSize: 11 }}
                        label={{ value: 'Qubits', position: 'insideBottom', offset: -2, fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="variance" fill="#43D9E6" name="Off-diag Variance" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-1">Circuit Depth vs Off-diagonal Variance</h3>
                  <p className="text-xs text-text-muted mb-3">Fixed qubits = {byDepth[0]?.n_qubits ?? '—'}</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={depthChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                      <XAxis dataKey="depth" tick={{ fill: '#A7B2C8', fontSize: 11 }}
                        label={{ value: 'Depth', position: 'insideBottom', offset: -2, fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="variance" fill="#8B7CFF" name="Off-diag Variance" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Effective Rank — Qubit Sweep</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={qubitChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                      <XAxis dataKey="qubits" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip {...tooltipStyle} />
                      <Line type="monotone" dataKey="eff_rank" stroke="#42C99A" strokeWidth={2} dot={{ r: 4 }} name="Eff. Rank" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Accuracy — Qubit Sweep</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={qubitChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                      <XAxis dataKey="qubits" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip {...tooltipStyle} />
                      <Line type="monotone" dataKey="accuracy" stroke="#F0B65A" strokeWidth={2} dot={{ r: 4 }} name="Accuracy (%)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Kernel matrix viewer */}
              <div className="card p-5">
                <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Kernel Matrix Viewer</h3>
                <p className="text-xs text-text-muted mb-3">Click an experiment row to view its kernel matrix heatmap</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="table-wrapper rounded-card">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Qubits</th>
                          <th>Depth</th>
                          <th>Variance</th>
                          <th>Accuracy</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...byQubits, ...byDepth.filter(r => !byQubits.find(q => q.n_qubits === r.n_qubits && q.circuit_depth === r.circuit_depth))].map((r, i) => (
                          <tr key={i} className="cursor-pointer" onClick={() => {
                            setSelectedMatrix(r.kernel_matrix)
                            setSelectedTitle(`${r.n_qubits}q depth ${r.circuit_depth}`)
                          }}>
                            <td className="font-mono text-violet">{r.n_qubits}</td>
                            <td className="font-mono">{r.circuit_depth}</td>
                            <td className="font-mono text-xs text-cyan-accent">{r.kernel_statistics.off_diag_variance.toFixed(8)}</td>
                            <td className="font-mono text-success">{(r.metrics.accuracy * 100).toFixed(1)}%</td>
                            <td className="text-xs text-text-muted">view</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    {selectedMatrix ? (
                      <KernelHeatmap matrix={selectedMatrix.slice(0, 25).map(r => r.slice(0, 25))} title={selectedTitle} size={260} />
                    ) : (
                      <p className="text-sm text-text-muted">Select a row to view heatmap</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
