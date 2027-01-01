import {
  BarChart3,
  BrainCircuit,
  Database,
  FileText,
  History,
  LayoutDashboard,
  ScanSearch,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { HealthResponse, PageKey } from '../types'

interface SidebarProps {
  activePage: PageKey
  onNavigate: (page: PageKey) => void
  health: HealthResponse | null
  mobileOpen: boolean
  onCloseMobile: () => void
}

const DETECTION_NAV: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'scanner', label: 'Job Scanner', icon: ScanSearch },
  { key: 'history', label: 'Detection History', icon: History },
  { key: 'analytics', label: 'Fraud Analytics', icon: BarChart3 },
]

const SYSTEM_NAV: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'models', label: 'ML Model Insights', icon: BrainCircuit },
  { key: 'dataset', label: 'Dataset & Batch Lab', icon: Database },
  { key: 'reports', label: 'Reports', icon: FileText },
]

export function Sidebar({
  activePage,
  onNavigate,
  health,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const renderNavItem = ({
    key,
    label,
    icon: Icon,
  }: {
    key: PageKey
    label: string
    icon: typeof LayoutDashboard
  }) => {
    const active = activePage === key
    return (
      <button
        key={key}
        onClick={() => {
          onNavigate(key)
          onCloseMobile()
        }}
        className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-all duration-150 ${
          active
            ? 'bg-gradient-to-r from-indigo-500/25 to-blue-500/15 text-indigo-200 ring-1 ring-indigo-400/40 shadow-sm'
            : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${
            active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
          }`}
        />
        <span className="truncate">{label}</span>
      </button>
    )
  }

  const content = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-500/25">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold tracking-tight text-white">
              JobGuard <span className="text-indigo-400">AI</span>
            </p>
            <p className="text-[10px] font-medium text-slate-400">Fraud Intelligence Console</p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Fraud Detection
          </p>
          <div className="space-y-1">{DETECTION_NAV.map(renderNavItem)}</div>
        </div>

        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Models &amp; Data
          </p>
          <div className="space-y-1">{SYSTEM_NAV.map(renderNavItem)}</div>
        </div>
      </div>

      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.dataset_loaded ? 'bg-indigo-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span>{health?.dataset_loaded ? 'AI Engine Online' : 'Waking AI Engine...'}</span>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {health?.dataset_loaded
              ? `${health.total_jobs.toLocaleString()} jobs · ${health.best_model || 'ML Ready'}`
              : 'Connecting to Render API'}
          </p>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 w-64 max-w-[80vw]">{content}</div>
        </div>
      )}
    </>
  )
}
