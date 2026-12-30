import {
  BarChart3,
  BrainCircuit,
  Database,
  FileText,
  History,
  LayoutDashboard,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react'
import type { HealthResponse, PageKey } from '../types'

interface TopNavProps {
  activePage: PageKey
  onNavigate: (page: PageKey) => void
  health: HealthResponse | null
}

const NAV_ITEMS: { key: PageKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'scanner', label: 'Job Scanner', icon: ScanSearch },
  { key: 'history', label: 'Detection History', icon: History },
  { key: 'analytics', label: 'Fraud Analytics', icon: BarChart3 },
  { key: 'models', label: 'ML Model Insights', icon: BrainCircuit },
  { key: 'dataset', label: 'Dataset Management', icon: Database },
  { key: 'reports', label: 'Reports', icon: FileText },
]

export function TopNav({ activePage, onNavigate, health }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-blue-600 text-white shadow-md shadow-teal-500/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-base font-extrabold tracking-tight text-slate-900">
                JobGuard <span className="text-teal-600">AI</span>
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Intelligent Fake Job Detection System
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.dataset_loaded ? 'bg-teal-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="font-semibold text-slate-700">
              {health?.dataset_loaded
                ? `${health.total_jobs.toLocaleString()} Jobs Loaded · ${health.best_model || 'ML Ready'}`
                : 'Connecting API...'}
            </span>
          </div>
        </div>

        <nav className="-mb-px flex items-center gap-1.5 overflow-x-auto pb-2.5 pt-0.5">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activePage === key
            return (
              <button
                key={key}
                onClick={() => onNavigate(key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                  active
                    ? 'bg-teal-600 text-white shadow-sm shadow-teal-500/25'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-teal-100' : 'text-slate-400'}`} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
