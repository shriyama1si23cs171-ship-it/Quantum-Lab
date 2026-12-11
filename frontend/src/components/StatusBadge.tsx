import clsx from 'clsx'
import type { ExperimentStatus } from '../types'

const statusConfig: Record<ExperimentStatus, { label: string; classes: string; dotClass: string }> = {
  pending: { label: 'Pending', classes: 'bg-warning/10 text-warning', dotClass: 'bg-warning' },
  running: { label: 'Running', classes: 'bg-cyan-accent/10 text-cyan-accent', dotClass: 'bg-cyan-accent animate-pulse' },
  completed: { label: 'Completed', classes: 'bg-success/10 text-success', dotClass: 'bg-success' },
  failed: { label: 'Failed', classes: 'bg-red-500/10 text-red-400', dotClass: 'bg-red-400' },
  cancelled: { label: 'Cancelled', classes: 'bg-navy-700 text-text-secondary', dotClass: 'bg-text-muted' },
}

export default function StatusBadge({ status }: { status: ExperimentStatus }) {
  const cfg = statusConfig[status] ?? statusConfig.pending
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium', cfg.classes)}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', cfg.dotClass)} />
      {cfg.label}
    </span>
  )
}
