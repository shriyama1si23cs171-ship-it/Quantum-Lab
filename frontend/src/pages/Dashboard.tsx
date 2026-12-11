import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, FlaskConical, Atom, Microscope,
  Activity, ArrowRight, Clock, CircleCheck, TriangleAlert
} from 'lucide-react'
import { getDashboardStats } from '../services/api'
import type { DashboardStats } from '../types'
import MetricCard from '../components/MetricCard'
import StatusBadge from '../components/StatusBadge'
import PageHeader from '../components/PageHeader'
import { CardSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const quickLinks = [
  { path: '/datasets', label: 'Dataset Explorer', desc: 'Configure and inspect data', icon: FlaskConical, color: 'text-cyan-accent' },
  { path: '/quantum-kernel', label: 'Quantum Kernel', desc: 'Run fidelity kernel experiments', icon: Atom, color: 'text-violet' },
  { path: '/bandwidth', label: 'Bandwidth Analysis', desc: 'Sweep input scaling values', icon: Activity, color: 'text-warning' },
  { path: '/comparison', label: 'Model Comparison', desc: 'Compare quantum vs classical', icon: Microscope, color: 'text-success' },
]

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getDashboardStats()
      .then(setStats)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-container">
      {/* Header */}
      <PageHeader
        title="Research Dashboard"
        subtitle="Quantum Kernel Experiments — Bandwidth, Concentration and Classical Baselines"
        icon={<LayoutDashboard size={20} />}
      />

      {/* Hero text */}
      <div className="card p-6 mb-6 bg-grid">
        <div className="max-w-3xl">
          <h2 className="text-lg font-heading font-semibold text-text-primary mb-2">
            When Do Quantum Kernels Stop Being Useful?
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed">
            This platform provides reproducible experimental infrastructure to investigate the practical
            limitations of quantum kernel methods. Configure datasets, run fidelity-based quantum kernel
            SVM experiments, analyse bandwidth and concentration effects, and compare performance against
            tuned classical SVM baselines — all from a single research environment.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="badge-violet">Fidelity Quantum Kernels</span>
            <span className="badge-cyan">Input Scaling Analysis</span>
            <span className="badge bg-success/15 text-success">Kernel Concentration</span>
            <span className="badge bg-warning/15 text-warning">Classical Baselines</span>
            <span className="badge-muted">Exact Statevector Simulation</span>
          </div>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <CardSkeleton key={i} />)
        ) : error ? (
          <div className="col-span-5 card p-4 flex items-center gap-2 text-red-400 text-sm">
            <TriangleAlert size={16} />
            Failed to load stats: {error}
          </div>
        ) : (
          <>
            <MetricCard
              label="Total Experiments"
              value={stats?.total_experiments ?? null}
              icon={<FlaskConical size={16} />}
              accent="violet"
              empty="Run your first experiment"
            />
            <MetricCard
              label="Quantum Experiments"
              value={stats?.quantum_experiments ?? null}
              icon={<Atom size={16} />}
              accent="cyan"
              empty="No quantum experiments"
            />
            <MetricCard
              label="Classical Baselines"
              value={stats?.classical_experiments ?? null}
              icon={<Microscope size={16} />}
              accent="success"
              empty="No classical experiments"
            />
            <MetricCard
              label="Best Accuracy"
              value={stats?.best_accuracy != null ? (stats.best_accuracy * 100).toFixed(2) : null}
              unit="%"
              icon={<CircleCheck size={16} />}
              accent="success"
              empty="Complete an experiment"
            />
            <MetricCard
              label="Avg Kernel Variance"
              value={stats?.avg_kernel_variance != null ? stats.avg_kernel_variance.toFixed(6) : null}
              icon={<Activity size={16} />}
              accent="warning"
              empty="No kernel data"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick access */}
        <div className="lg:col-span-1">
          <h2 className="section-title mb-4">Research Modules</h2>
          <div className="space-y-2">
            {quickLinks.map(link => {
              const Icon = link.icon
              return (
                <Link key={link.path} to={link.path}>
                  <motion.div
                    whileHover={{ x: 3 }}
                    className="card-hover p-4 flex items-center gap-3"
                  >
                    <div className={`p-2 rounded-lg bg-navy-700 ${link.color}`}>
                      <Icon size={16} strokeWidth={1.75} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text-primary">{link.label}</p>
                      <p className="text-xs text-text-secondary truncate">{link.desc}</p>
                    </div>
                    <ArrowRight size={14} className="text-text-muted flex-shrink-0" />
                  </motion.div>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Recent experiments */}
        <div className="lg:col-span-2">
          <div className="section-header">
            <h2 className="section-title">Recent Experiments</h2>
            <Link to="/experiments" className="btn-ghost text-xs">
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card p-4 animate-pulse">
                  <div className="h-4 bg-navy-700 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-navy-700 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : !stats?.recent_experiments?.length ? (
            <div className="card">
              <EmptyState
                title="No experiments yet"
                description="Configure your first experiment in the Quantum Kernel or Classical Baselines module."
                icon={<FlaskConical size={24} strokeWidth={1.5} />}
                action={
                  <Link to="/quantum-kernel" className="btn-primary text-sm">
                    Start First Experiment
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="space-y-2">
              {stats.recent_experiments.map(exp => (
                <Link key={exp.id} to={`/experiments/${exp.id}`}>
                  <motion.div
                    whileHover={{ x: 2 }}
                    className="card-hover p-4 flex items-center gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium text-text-primary truncate">{exp.name}</p>
                        <StatusBadge status={exp.status} />
                      </div>
                      <div className="flex items-center gap-3 text-xs text-text-muted">
                        <span className="font-mono">{exp.dataset_name}</span>
                        <span>·</span>
                        <span className="capitalize">{exp.model_type.replace(/_/g, ' ')}</span>
                        {exp.n_qubits && <><span>·</span><span>{exp.n_qubits}q</span></>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {exp.accuracy != null && (
                        <p className="text-sm font-mono font-semibold text-success">
                          {(exp.accuracy * 100).toFixed(1)}%
                        </p>
                      )}
                      <div className="flex items-center gap-1 text-xs text-text-muted">
                        <Clock size={11} />
                        <span>{timeAgo(exp.created_at)}</span>
                      </div>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Research objectives */}
      <div className="mt-8 card p-6">
        <h2 className="text-base font-heading font-semibold text-text-primary mb-4">Research Objectives</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              number: '01',
              title: 'Bandwidth & Input Scaling',
              desc: 'Investigate how the encoding angle range (alpha) affects kernel similarity structure and downstream classification performance.',
              color: 'text-violet'
            },
            {
              number: '02',
              title: 'Kernel Concentration',
              desc: 'Measure whether off-diagonal kernel values converge as qubit count or circuit depth increases — an indicator of reduced discriminative power.',
              color: 'text-cyan-accent'
            },
            {
              number: '03',
              title: 'Classical Comparison',
              desc: 'Provide fairly tuned Linear and RBF SVM baselines on identical data splits. Performance alone does not establish quantum advantage.',
              color: 'text-success'
            },
          ].map(obj => (
            <div key={obj.number} className="bg-navy-900 rounded-lg p-4 border border-border">
              <span className={`font-mono text-xs font-semibold ${obj.color} mb-2 block`}>{obj.number}</span>
              <h3 className="text-sm font-heading font-semibold text-text-primary mb-1">{obj.title}</h3>
              <p className="text-xs text-text-secondary leading-relaxed">{obj.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
