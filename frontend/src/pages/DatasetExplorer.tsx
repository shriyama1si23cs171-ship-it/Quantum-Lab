import { useEffect, useState } from 'react'
import { Database, RefreshCw, Upload } from 'lucide-react'
import { getDatasetInfo, listDatasets, uploadDataset } from '../services/api'
import type { Dataset, DatasetInfo } from '../types'
import PageHeader from '../components/PageHeader'
import { CardSkeleton } from '../components/LoadingSkeleton'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts'

const DATASET_OPTIONS = [
  { id: 'two_moons', label: 'Two Moons', note: 'Nonlinear, 2D synthetic' },
  { id: 'circles', label: 'Concentric Circles', note: 'Nonlinear, 2D synthetic' },
  { id: 'iris', label: 'Iris', note: 'Multiclass, 4 features (real)' },
  { id: 'breast_cancer', label: 'Breast Cancer Wisconsin', note: 'Binary, 30 features (real)' },
]

const COLORS = ['#8B7CFF', '#43D9E6', '#42C99A', '#F0B65A', '#FF6B6B']

export default function DatasetExplorer() {
  const [selected, setSelected] = useState('two_moons')
  const [nSamples, setNSamples] = useState(100)
  const [nFeatures, setNFeatures] = useState(2)
  const [noise, setNoise] = useState(0.1)
  const [info, setInfo] = useState<DatasetInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadResult, setUploadResult] = useState<Record<string, unknown> | null>(null)

  const load = () => {
    setLoading(true)
    setError(null)
    getDatasetInfo(selected, { n_samples: nSamples, n_features: nFeatures, noise, random_seed: 42 })
      .then(setInfo)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [selected])

  const classDistData = info
    ? Object.entries(info.class_distribution).map(([k, v]) => ({ class: `Class ${k}`, count: v }))
    : []

  const featureStatsData = info
    ? Object.entries(info.statistics).map(([name, s]) => ({
        name: name.length > 15 ? name.slice(0, 13) + '…' : name,
        mean: parseFloat(s.mean.toFixed(3)),
        std: parseFloat(s.std.toFixed(3)),
      }))
    : []

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const result = await uploadDataset(file)
      setUploadResult(result)
    } catch (err: unknown) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="page-container">
      <PageHeader
        title="Dataset Explorer"
        subtitle="Configure, inspect and visualise datasets for experiments"
        icon={<Database size={20} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Config panel */}
        <div className="lg:col-span-1 space-y-5">
          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Dataset Selection</h3>
            <div className="space-y-2">
              {DATASET_OPTIONS.map(ds => (
                <button
                  key={ds.id}
                  onClick={() => setSelected(ds.id)}
                  className={`w-full text-left rounded-lg px-3 py-2.5 border transition-all duration-150 ${
                    selected === ds.id
                      ? 'bg-violet/10 border-violet/30 text-violet'
                      : 'bg-navy-900 border-border text-text-secondary hover:border-violet/20 hover:text-text-primary'
                  }`}
                >
                  <p className="text-sm font-medium">{ds.label}</p>
                  <p className="text-xs opacity-70">{ds.note}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Configuration</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Samples: {nSamples}</label>
                <input type="range" min={20} max={500} step={10} value={nSamples}
                  onChange={e => setNSamples(+e.target.value)}
                  className="w-full accent-violet" />
              </div>
              <div>
                <label className="label">Features: {nFeatures}</label>
                <input type="range" min={2} max={10} value={nFeatures}
                  onChange={e => setNFeatures(+e.target.value)}
                  className="w-full accent-violet"
                  disabled={selected === 'two_moons' || selected === 'circles'}
                />
                {(selected === 'two_moons' || selected === 'circles') && (
                  <p className="text-xs text-text-muted mt-1">Fixed 2 features for synthetic data</p>
                )}
              </div>
              {(selected === 'two_moons' || selected === 'circles') && (
                <div>
                  <label className="label">Noise: {noise.toFixed(2)}</label>
                  <input type="range" min={0} max={0.5} step={0.01} value={noise}
                    onChange={e => setNoise(+e.target.value)}
                    className="w-full accent-violet" />
                </div>
              )}
              <button onClick={load} disabled={loading} className="btn-primary w-full justify-center">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                {loading ? 'Loading…' : 'Preview Dataset'}
              </button>
            </div>
          </div>

          {/* CSV upload */}
          <div className="card p-5">
            <h3 className="text-sm font-heading font-semibold text-text-primary mb-3">Upload CSV</h3>
            <label className="flex flex-col items-center gap-2 border border-dashed border-border rounded-lg p-4 cursor-pointer hover:border-violet/40 transition-colors">
              <Upload size={20} className="text-text-muted" />
              <span className="text-xs text-text-secondary">Click to upload .csv file</span>
              <input type="file" accept=".csv" className="hidden" onChange={handleUpload} />
            </label>
            {uploadResult && (
              <div className="mt-3 text-xs text-text-secondary space-y-1">
                <p><span className="text-text-muted">Rows:</span> {String(uploadResult.n_rows)}</p>
                <p><span className="text-text-muted">Columns:</span> {String(uploadResult.n_cols)}</p>
                <p><span className="text-text-muted">Missing:</span> {String(uploadResult.missing_values)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Info panel */}
        <div className="lg:col-span-3 space-y-5">
          {error && (
            <div className="card p-4 border-red-500/20 bg-red-500/5 text-red-400 text-sm">{error}</div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : info && (
            <>
              {/* Stats row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Samples', value: info.n_samples },
                  { label: 'Features', value: info.n_features },
                  { label: 'Classes', value: info.n_classes },
                  { label: 'Missing Values', value: info.missing_values },
                ].map(m => (
                  <div key={m.label} className="card p-4">
                    <p className="metric-label">{m.label}</p>
                    <p className="metric-value text-violet">{m.value}</p>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-5">
                  <h3 className="text-sm font-medium text-text-secondary mb-4">Class Distribution</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={classDistData} barSize={36}>
                      <XAxis dataKey="class" tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: '#172238', border: '1px solid rgba(139,124,255,0.2)', borderRadius: 8 }}
                        labelStyle={{ color: '#F4F6FC' }}
                      />
                      <Bar dataKey="count">
                        {classDistData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card p-5">
                  <h3 className="text-sm font-medium text-text-secondary mb-4">Feature Statistics (mean / std)</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={featureStatsData} barSize={16}>
                      <XAxis dataKey="name" tick={{ fill: '#A7B2C8', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#A7B2C8', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: '#172238', border: '1px solid rgba(139,124,255,0.2)', borderRadius: 8 }}
                        labelStyle={{ color: '#F4F6FC' }}
                      />
                      <Bar dataKey="mean" fill="#8B7CFF" name="Mean" />
                      <Bar dataKey="std" fill="#43D9E6" name="Std Dev" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Sample data table */}
              <div className="card">
                <div className="px-5 py-4 border-b border-border">
                  <h3 className="text-sm font-medium text-text-primary">Sample Rows (first 10)</h3>
                </div>
                <div className="table-wrapper rounded-none border-0">
                  <table className="data-table">
                    <thead>
                      <tr>
                        {info.feature_names.map(f => (
                          <th key={f}>{f}</th>
                        ))}
                        <th>target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {info.sample_rows.map((row, i) => (
                        <tr key={i}>
                          {info.feature_names.map(f => (
                            <td key={f} className="font-mono text-xs">
                              {typeof row[f] === 'number' ? (row[f] as number).toFixed(4) : String(row[f])}
                            </td>
                          ))}
                          <td className="font-mono text-xs text-violet">{String(row.target)}</td>
                        </tr>
                      ))}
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
