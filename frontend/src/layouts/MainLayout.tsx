import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Database, Atom, Activity, FlaskConical,
  Microscope, BarChart3, Settings2, FileText,
  Menu, X, Zap
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/datasets', label: 'Dataset Explorer', icon: Database },
  { path: '/quantum-kernel', label: 'Quantum Kernel', icon: Atom },
  { path: '/bandwidth', label: 'Bandwidth Analysis', icon: Activity },
  { path: '/concentration', label: 'Concentration', icon: FlaskConical },
  { path: '/classical', label: 'Classical Baselines', icon: Microscope },
  { path: '/comparison', label: 'Model Comparison', icon: BarChart3 },
  { path: '/experiments', label: 'Experiments', icon: Settings2 },
  { path: '/reports', label: 'Reports', icon: FileText },
]

function SidebarItem({ item, collapsed }: { item: typeof navItems[0]; collapsed: boolean }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={({ isActive }) =>
        clsx(
          'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
          isActive
            ? 'bg-violet/15 text-violet border border-violet/20'
            : 'text-text-secondary hover:bg-navy-700 hover:text-text-primary'
        )
      }
    >
      <Icon size={16} strokeWidth={1.75} className="flex-shrink-0" />
      {!collapsed && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="truncate"
        >
          {item.label}
        </motion.span>
      )}
    </NavLink>
  )
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex h-screen bg-navy-950 overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 60 : 240 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="hidden md:flex flex-col flex-shrink-0 bg-navy-900 border-r border-border overflow-hidden"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-3 h-14 border-b border-border flex-shrink-0">
          <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-violet to-cyan-accent rounded-lg flex items-center justify-center">
            <Zap size={16} className="text-white" strokeWidth={2.5} />
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col leading-tight min-w-0"
            >
              <span className="text-xs font-heading font-bold text-text-primary uppercase tracking-widest truncate">
                Quantum Lab
              </span>
              <span className="text-[10px] text-text-secondary tracking-wide truncate">
                Research Intelligence
              </span>
            </motion.div>
          )}
          <button
            onClick={() => setCollapsed(c => !c)}
            className="ml-auto text-text-muted hover:text-text-primary transition-colors flex-shrink-0"
          >
            <Menu size={15} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map(item => (
            <SidebarItem key={item.path} item={item} collapsed={collapsed} />
          ))}
        </nav>

        {/* Footer */}
        {!collapsed && (
          <div className="px-3 py-3 border-t border-border">
            <p className="text-[10px] text-text-muted font-mono leading-relaxed">
              v1.0.0 · Quantum Kernel<br />
              Research Platform
            </p>
          </div>
        )}
      </motion.aside>

      {/* Mobile nav overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'tween', duration: 0.2 }}
              className="fixed left-0 top-0 h-full w-60 bg-navy-900 border-r border-border z-50 md:hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-4 h-14 border-b border-border">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-gradient-to-br from-violet to-cyan-accent rounded-lg flex items-center justify-center">
                    <Zap size={14} className="text-white" />
                  </div>
                  <span className="text-sm font-heading font-bold text-text-primary">Quantum Lab</span>
                </div>
                <button onClick={() => setMobileOpen(false)} className="text-text-secondary hover:text-text-primary">
                  <X size={18} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
                {navItems.map(item => (
                  <div key={item.path} onClick={() => setMobileOpen(false)}>
                    <SidebarItem item={item} collapsed={false} />
                  </div>
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="md:hidden flex items-center gap-3 px-4 h-14 bg-navy-900 border-b border-border flex-shrink-0">
          <button onClick={() => setMobileOpen(true)} className="text-text-secondary hover:text-text-primary">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-violet to-cyan-accent rounded-md flex items-center justify-center">
              <Zap size={12} className="text-white" />
            </div>
            <span className="text-sm font-heading font-bold text-text-primary">Quantum Lab</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="min-h-full"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
