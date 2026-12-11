import { useEffect, useState, useCallback } from 'react'
import { Settings2, Trash2, Eye, RefreshCw, Download } from 'lucide-react'
import { listExperiments, getExperiment, deleteExperiment, downloadExperimentCsv, downloadExperimentPdf, triggerDownload } from '../services/api'
import type { Experiment } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import KernelHeatmap from '../components/KernelHeatmap'

export default function ExperimentManagement() {
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [selected, setSelected] = useState<Experiment | null>(null)
  const [fullResults, setFullResults] = useState<Record<string, unknown> | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    listExperiments({ limit: 100, status: filterStatus || undefined, model_type: filterType || undefined })
      .then(r => { setExperiments(r.experiments); setTotal(r.total) })
      .finally(() => setLoading(false))
  }, [filterStatus, filterType])

  useEffect(() => { load() }, [load])

  const selectExperiment = (exp: Experiment) => {
    setSelected(exp)
    if (exp.results_json) {
      try { setFullResults(JSON.parse(exp.results_json)) } catch { setFullResults(null) }
    } else {
      setFullResults(null)
    }
  }

  const handleDelete = async (id: number) => {
    setDeleting(true)
    try {
      await deleteExperiment(id)
      setExperiments(prev => prev.filter(e => e.id !== id))
      if (selected?.id === id) setSelected(null)
    } catch {}
    setDeleting(false)
    setConfirmDelete(null)
  }

  const handleDownloadCsv = async (id: number) => {
    try {
      const blob = await downloadExperimentCsv(id)
      triggerDownload(blob, `experiment_${id}.csv`)
    } catch {}
  }

  const handleDownloadPdf = async (id: number) => {
    try {
      const blob = await downloadExperimentPdf(id)
      triggerDownload(blob, `experiment_${id}_report.pdf`)
    } catch (e: unknown) {
      alert((e as Error).message)
    }
  }

  // Refresh running experiments
  useEffect(() => {
    const running = experiments.filter(e => e.status === 'pending' || e.status === 'running')
    if (!running.length) return
    const interval = setInterval(async () => {
      const updated = await Promise.all(running.map(e => getExperiment(e.id).catch(() => e)))
      setExperiments(prev => prev.map(e => updated.find(u => u.id === e.id) ?? e))
    }, 3000)
    return () => clearInterval(interval)
  }, [experiments])

  const kMatrix = fullResults
    ? (fullResults as Record<string, unknown>).kernel_matrix_train as number[][] | undefined
    : undefined

  const metrics = fullResults
    ? (fullResults as Record<string, unknown>).metrics as Record<string, unknown> | undefined
    : undefined

  return (
    <div className="page-container">
      <PageHeader
        title="Experiment Management"
        subtitle="View, compare, download and manage all experiment records"
        icon={<Settings2 size={20} />}
        actions={
          <button onClick={load} className="btn-secondary">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="flex gap-2">
            <select className="select-field flex-1 text-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All statuses</option>
              {['pending', 'running', 'completed', 'failed'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select className="select-field flex-1 text-xs" value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="">All types</option>
              {['quantum_kernel', 'linear_svm', 'rbf_svm', 'bandwidth_analysis', 'concentration_analysis'].map(t => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div className="text-xs text-text-muted">{total} experiment{total !== 1 ? 's' : ''} total</div>

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="card h-16 animate-pulse" />
              ))}
            </div>
          ) : experiments.length === 0 ? (
            <div className="card">
              <EmptyState title="No experiments" description="Run an experiment from any research module" />
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
              {experiments.map(exp => (
                <div
                  key={exp.id}
                  onClick={() => selectExperiment(exp)}
                  className={`card-hover p-3 cursor-pointer ${selected?.id === exp.id ? 'border-violet/40 bg-violet/5' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">{exp.name}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-text-muted">
                        <span className="font-mono">{exp.dataset_name}</span>
                        <span>·</span>
                        <span>{exp.model_type.replace(/_/g, ' ')}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <StatusBadge status={exp.status} />
                      {exp.accuracy != null && (
                        <span className="font-mono text-xs text-success">{(exp.accuracy * 100).toFixed(1)}%</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={e => { e.stopPropagation(); handleDownloadCsv(exp.id) }}
                      className="btn-ghost text-xs py-1 px-2"
                      title="Download CSV"
                    >
                      <Download size={11} /> CSV
                    </button>
                    {exp.status === 'completed' && (
                      <button
                        onClick={e => { e.stopPropagation(); handleDownloadPdf(exp.id) }}
                        className="btn-ghost text-xs py-1 px-2"
                        title="Download PDF"
                      >
                        <Download size={11} /> PDF
                      </button>
                    )}
                    <button
                      onClick={e => { e.stopPropagation(); setConfirmDelete(exp.id) }}
                      className="ml-auto text-red-400/60 hover:text-red-400 transition-colors p-1"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-3">
          {!selected ? (
            <div className="card h-full flex items-center justify-center">
              <EmptyState
                title="Select an experiment"
                description="Click an experiment from the list to view its details"
                icon={<Eye size={24} strokeWidth={1.5} />}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="card p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-base font-heading font-semibold text-text-primary">{selected.name}</h2>
                    {selected.description && <p className="text-xs text-text-muted mt-0.5">{selected.description}</p>}
                  </div>
                  <StatusBadge status={selected.status} />
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {[
                    ['ID', `#${selected.id}`],
                    ['Model Type', selected.model_type.replace(/_/g, ' ')],
                    ['Dataset', selected.dataset_name],
                    ['Samples', String(selected.n_samples)],
                    ['Features', String(selected.n_features)],
                    ['Test Size', `${(selected.test_size * 100).toFixed(0)}%`],
                    ['Seed', String(selected.random_seed)],
                    ...(selected.n_qubits ? [['Qubits', String(selected.n_qubits)], ['Depth', String(selected.circuit_depth)], ['Input Scaling', String(selected.input_scaling)]] : []),
                    ...(selected.classical_kernel ? [['Kernel', selected.classical_kernel]] : []),
                    ['Created', new Date(selected.created_at).toLocaleString()],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-1 border-b border-border/40">
                      <span className="text-text-muted text-xs">{k}</span>
                      <span className="font-mono text-xs text-text-primary">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selected.error_message && (
                <div className="card p-4 border-red-500/20 bg-red-500/5">
                  <p className="text-xs font-mono text-red-400">{selected.error_message}</p>
                </div>
              )}

              {metrics && (
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-3">Performance</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Accuracy', value: selected.accuracy != null ? (selected.accuracy * 100).toFixed(2) + '%' : '—', color: 'text-success' },
                      { label: 'F1 Score', value: selected.f1_score?.toFixed(4) ?? '—', color: 'text-violet' },
                      { label: 'Train Time', value: selected.training_time?.toFixed(4) + 's' ?? '—', color: 'text-warning' },
                      { label: 'Total Time', value: selected.total_time?.toFixed(2) + 's' ?? '—', color: 'text-cyan-accent' },
                    ].map(m => (
                      <div key={m.label} className="bg-navy-900 rounded-lg p-3">
                        <p className="text-xs text-text-muted mb-1">{m.label}</p>
                        <p className={`font-mono text-sm font-semibold ${m.color}`}>{m.value}</p>
                      </div>
                    ))}
                  </div>
                  {selected.kernel_variance != null && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="bg-navy-900 rounded-lg p-3">
                        <p className="text-xs text-text-muted mb-1">Kernel Variance</p>
                        <p className="font-mono text-sm text-cyan-accent">{selected.kernel_variance.toFixed(8)}</p>
                      </div>
                      <div className="bg-navy-900 rounded-lg p-3">
                        <p className="text-xs text-text-muted mb-1">Effective Rank</p>
                        <p className="font-mono text-sm text-text-primary">{selected.effective_rank?.toFixed(4) ?? '—'}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {kMatrix && (
                <div className="card p-5">
                  <h3 className="text-sm font-heading font-semibold text-text-primary mb-4">Kernel Matrix Heatmap</h3>
                  <KernelHeatmap matrix={kMatrix.slice(0, 25).map(r => r.slice(0, 25))} size={260} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete !== null && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="card p-6 max-w-sm w-full">
            <h3 className="font-heading font-semibold text-text-primary mb-2">Delete Experiment</h3>
            <p className="text-sm text-text-secondary mb-4">This action cannot be undone. The experiment record and results will be permanently removed.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete)} disabled={deleting}
                className="flex-1 justify-center inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-sm font-medium hover:bg-red-500/20 transition-colors">
                {deleting ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
