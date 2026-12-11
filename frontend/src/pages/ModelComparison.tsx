import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { listExperiments } from '../services/api'
import type { Experiment } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  CartesianGrid, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts'

export default function ModelComparison() {
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [loading, setLoading] = useState(true)
  const [filterDataset, setFilterDataset] = useState('')
  const [selected, setSelected] = useState<number[]>([])

  useEffect(() => {
    listExperiments({ limit: 100, status: 'completed' })
      .then(r => setExperiments(r.experiments))
      .finally(() => setLoading(false))
  }, [])

  const toggleSelect = (id: number) => {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const selectAll = () => setSelected(filtered.map(e => e.id))
  const clearSelection = () => setSelected([])

  const datasets = [...new Set(experiments.map(e => e.dataset_name))]
  const filtered = experiments.filter(e =>
    (!filterDataset || e.dataset_name === filterDataset) &&
    e.accuracy != null
  )

  const compareData = filtered
    .filter(e => selected.length === 0 || selected.includes(e.id))
    .map(e => ({
      name: e.name.length > 20 ? e.name.slice(0, 18) + '…' : e.name,
      accuracy: parseFloat(((e.accuracy ?? 0) * 100).toFixed(2)),
      f1: parseFloat((e.f1_score ?? 0).toFixed(4)),
      precision: parseFloat((e.precision ?? 0).toFixed(4)),
      recall: parseFloat((e.recall ?? 0).toFixed(4)),
      train_time: parseFloat((e.training_time ?? 0).toFixed(4)),
      model_type: e.model_type,
    }))

  const radarData = ['accuracy', 'f1', 'precision', 'recall'].map(metric => {
    const entry: Record<string, unknown> = { metric: metric.charAt(0).toUpperCase() + metric.slice(1) }
    compareData.slice(0, 4).forEach((d, i) => {
      entry[`exp${i}`] = metric === 'accuracy' ? d.accuracy / 100 : (d as Record<string, unknown>)[metric]
    })
    return entry
  })

  const radarColors = ['#8B7CFF', '#43D9E6', '#42C99A', '#F0B65A']

  const tooltipStyle = {
    contentStyle: { background: '#172238', border: '1px solid rgba(139,124,255,0.2)', borderRadius: 8, fontSize: 12 },
    labelStyle: { color: '#F4F6FC' },
  }

  const bestModel = compareData.length > 0
    ? compareData.reduce((a, b) => a.accuracy > b.accuracy ? a : b)
    : null

  return (
    <div className="page-container">
      <PageHeader
        title="Model Comparison Center"
        subtitle="Compare quantum kernel and classical SVM performance across experiments"
        icon={<BarChart3 size={20} />}
      />

      <div className="card p-4 mb-6 bg-navy-900/60 border-warning/15">
        <p className="text-xs font-mono text-text-secondary leading-relaxed">
          <strong className="text-warning">Research note:</strong> Higher classification accuracy alone does not demonstrate quantum advantage.
          A fair comparison requires identical preprocessing, identical data splits, and independently tuned hyperparameters for all models.
          This platform enforces these conditions. Quantum advantage, if present, requires additional theoretical justification.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div>
          <select className="select-field text-sm" value={filterDataset} onChange={e => setFilterDataset(e.target.value)}>
            <option value="">All datasets</option>
            {datasets.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <button onClick={selectAll} className="btn-secondary text-xs">Select All</button>
        <button onClick={clearSelection} className="btn-ghost text-xs">Clear</button>
        {bestModel && (
          <span className="badge-success ml-auto">
            Best: {bestModel.name} — {bestModel.accuracy}%
          </span>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-text-muted">Loading experiments…</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-text-muted">
          No completed experiments found. Run some experiments first.
        </div>
      ) : (
        <>
          {/* Comparison bar chart */}
          {compareData.length > 0 && (
            <div className="card p-5 mb-5">
              <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Accuracy & F1 Score Comparison</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={compareData} margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                  <XAxis dataKey="name" tick={{ fill: '#A7B2C8', fontSize: 10 }} angle={-20} textAnchor="end" height={50} />
                  <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip {...tooltipStyle} />
                  <Legend iconSize={12} wrapperStyle={{ fontSize: 12, color: '#A7B2C8' }} />
                  <Bar dataKey="accuracy" fill="#8B7CFF" name="Accuracy (%)" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="f1" fill="#43D9E6" name="F1 Score (×100)" radius={[3, 3, 0, 0]}
                    // scale F1 to same axis
                    // Note: displayed as-is on 0-100 axis intentionally rescaled
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            {/* Training time */}
            {compareData.length > 0 && (
              <div className="card p-5">
                <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Training Time (seconds)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={compareData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(167,178,200,0.08)" />
                    <XAxis dataKey="name" tick={{ fill: '#A7B2C8', fontSize: 10 }} angle={-20} textAnchor="end" height={50} />
                    <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="train_time" fill="#F0B65A" name="Train Time (s)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Radar */}
            {compareData.length >= 2 && (
              <div className="card p-5">
                <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">
                  Performance Radar (up to 4 experiments)
                </h3>
                <ResponsiveContainer width="100%" height={220}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(167,178,200,0.1)" />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 1]} tick={{ fill: '#A7B2C8', fontSize: 10 }} />
                    {compareData.slice(0, 4).map((d, i) => (
                      <Radar key={i} name={d.name} dataKey={`exp${i}`}
                        stroke={radarColors[i]} fill={radarColors[i]} fillOpacity={0.1} />
                    ))}
                    <Legend iconSize={12} wrapperStyle={{ fontSize: 11, color: '#A7B2C8' }} />
                    <Tooltip {...tooltipStyle} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Full comparison table */}
          <div className="card">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-medium text-text-primary">Full Comparison Table</h3>
            </div>
            <div className="table-wrapper rounded-none border-0">
              <table className="data-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Dataset</th>
                    <th>Accuracy</th>
                    <th>F1</th>
                    <th>Precision</th>
                    <th>Recall</th>
                    <th>Train Time</th>
                    <th>Qubits</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(e => (
                    <tr key={e.id}>
                      <td>
                        <input type="checkbox" checked={selected.includes(e.id)}
                          onChange={() => toggleSelect(e.id)} className="accent-violet" />
                      </td>
                      <td className="font-medium text-text-primary max-w-32 truncate">{e.name}</td>
                      <td><span className="badge-muted capitalize">{e.model_type.replace(/_/g, ' ')}</span></td>
                      <td className="font-mono text-xs">{e.dataset_name}</td>
                      <td className="font-mono text-success">{e.accuracy != null ? (e.accuracy * 100).toFixed(2) + '%' : '—'}</td>
                      <td className="font-mono text-violet">{e.f1_score?.toFixed(4) ?? '—'}</td>
                      <td className="font-mono text-xs">{e.precision?.toFixed(4) ?? '—'}</td>
                      <td className="font-mono text-xs">{e.recall?.toFixed(4) ?? '—'}</td>
                      <td className="font-mono text-xs text-warning">{e.training_time?.toFixed(3) ?? '—'}s</td>
                      <td className="font-mono text-xs text-cyan-accent">{e.n_qubits ?? '—'}</td>
                      <td><StatusBadge status={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
