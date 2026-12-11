import { motion } from 'framer-motion'
import clsx from 'clsx'

interface MetricCardProps {
  label: string
  value: string | number | null
  unit?: string
  icon?: React.ReactNode
  accent?: 'violet' | 'cyan' | 'success' | 'warning'
  trend?: string
  empty?: string
}

const accentColors = {
  violet: 'text-violet',
  cyan: 'text-cyan-accent',
  success: 'text-success',
  warning: 'text-warning',
}

export default function MetricCard({ label, value, unit, icon, accent = 'violet', trend, empty }: MetricCardProps) {
  const isEmpty = value === null || value === undefined
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.15 }}
      className="metric-card"
    >
      <div className="flex items-start justify-between">
        <span className="metric-label">{label}</span>
        {icon && (
          <span className={clsx('p-1.5 rounded-lg bg-navy-700', accentColors[accent])}>
            {icon}
          </span>
        )}
      </div>
      {isEmpty ? (
        <p className="text-sm text-text-muted italic">{empty ?? 'No data yet'}</p>
      ) : (
        <div className="flex items-baseline gap-1">
          <span className={clsx('metric-value font-mono', accentColors[accent])}>
            {typeof value === 'number' ? (Number.isInteger(value) ? value : value.toFixed(4)) : value}
          </span>
          {unit && <span className="text-xs text-text-secondary">{unit}</span>}
        </div>
      )}
      {trend && <p className="text-xs text-text-muted">{trend}</p>}
    </motion.div>
  )
}
