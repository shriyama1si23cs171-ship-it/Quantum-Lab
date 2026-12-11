import { useEffect, useState } from 'react'
import { FileText, Download, RefreshCw } from 'lucide-react'
import { listExperiments, downloadExperimentPdf, downloadExperimentCsv, downloadSummaryCsv, triggerDownload } from '../services/api'
import type { Experiment } from '../types'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'

export default function Reports() {
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState<number | string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listExperiments({ limit: 100, status: 'completed' })
      .then(r => setExperiments(r.experiments))
      .finally(() => setLoading(false))
  }, [])

  const downloadPdf = async (exp: Experiment) => {
    setDownloading(exp.id)
    setError(null)
    try {
      const blob = await downloadExperimentPdf(exp.id)
      triggerDownload(blob, `experiment_${exp.id}_report.pdf`)
    } catch (e: unknown) {
      setError(`PDF generation failed: ${(e as Error).message}`)
    }
    setDownloading(null)
  }

  const downloadCsv = async (exp: Experiment) => {
    setDownloading(`csv-${exp.id}`)
    try {
      const blob = await downloadExperimentCsv(exp.id)
      triggerDownload(blob, `experiment_${exp.id}.csv`)
    } catch {}
    setDownloading(null)
  }

  const downloadAll = async () => {
    setDownloading('all')
    try {
      const blob = await downloadSummaryCsv()
      triggerDownload(blob, 'experiments_summary.csv')
    } catch {}
    setDownloading(null)
  }

  return (
    <div className="page-container">
      <PageHeader
        title="Research Reports"
        subtitle="Export individual experiment reports or full research summaries"
        icon={<FileText size={20} />}
        actions={
          <button onClick={downloadAll} disabled={downloading === 'all'} className="btn-secondary">
            {downloading === 'all' ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
            Export All (CSV)
          </button>
        }
      />

      {error && (
        <div className="card p-3 mb-4 border-red-500/20 bg-red-500/5 text-red-400 text-sm">{error}</div>
      )}

      <div className="card p-5 mb-6 bg-navy-900/60">
        <h3 className="text-sm font-heading font-semibold text-text-primary mb-2">Report Contents</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-text-secondary">
          <div>
            <p className="font-medium text-text-primary mb-1">PDF Reports include:</p>
            <ul className="space-y-0.5 list-disc list-inside">
              <li>Experiment configuration</li>
              <li>Dataset description</li>
              <li>Mathematical definitions</li>
              <li>Performance metrics</li>
              <li>Kernel statistics</li>
              <li>Known limitations</li>
            </ul>
          </div>
          <div>
            <p className="font-medium text-text-primary mb-1">CSV exports include:</p>
            <ul className="space-y-0.5 list-disc list-inside">
              <li>All configuration parameters</li>
              <li>All performance metrics</li>
              <li>Kernel statistics</li>
              <li>Timing data</li>
              <li>Timestamps</li>
            </ul>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-16 animate-pulse" />)}
        </div>
      ) : experiments.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No completed experiments"
            description="Complete at least one experiment to generate reports."
            icon={<FileText size={24} strokeWidth={1.5} />}
          />
        </div>
      ) : (
        <div className="card">
          <div className="px-5 py-4 border-b border-border">
            <h3 className="text-sm font-medium text-text-primary">{experiments.length} Completed Experiments</h3>
          </div>
          <div className="divide-y divide-border">
            {experiments.map(exp => (
              <div key={exp.id} className="px-5 py-4 flex items-center gap-4 hover:bg-navy-700/30 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{exp.name}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                    <span className="font-mono">{exp.dataset_name}</span>
                    <span>·</span>
                    <span>{exp.model_type.replace(/_/g, ' ')}</span>
                    {exp.n_qubits && <><span>·</span><span>{exp.n_qubits}q</span></>}
                    {exp.accuracy != null && (
                      <><span>·</span><span className="text-success font-semibold">{(exp.accuracy * 100).toFixed(1)}%</span></>
                    )}
                  </div>
                </div>
                <StatusBadge status={exp.status} />
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => downloadCsv(exp)}
                    disabled={downloading === `csv-${exp.id}`}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    {downloading === `csv-${exp.id}` ? <RefreshCw size={12} className="animate-spin" /> : <Download size={12} />}
                    CSV
                  </button>
                  <button
                    onClick={() => downloadPdf(exp)}
                    disabled={downloading === exp.id}
                    className="btn-primary text-xs py-1.5 px-3"
                  >
                    {downloading === exp.id ? <RefreshCw size={12} className="animate-spin" /> : <Download size={12} />}
                    PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
