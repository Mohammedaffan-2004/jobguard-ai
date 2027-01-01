import { useEffect, useState } from 'react'
import { Menu, ShieldCheck } from 'lucide-react'
import { Sidebar } from './layout/Sidebar'
import { DatasetPage } from './pages/DatasetPage'
import { FraudAnalyticsPage } from './pages/FraudAnalyticsPage'
import { HistoryPage } from './pages/HistoryPage'
import { JobScannerPage } from './pages/JobScannerPage'
import { ModelInsightsPage } from './pages/ModelInsightsPage'
import { OverviewPage } from './pages/OverviewPage'
import { ReportsPage } from './pages/ReportsPage'
import { fetchHealth } from './services/api'
import type { HealthResponse, PageKey } from './types'

const PAGE_TITLES: Record<PageKey, string> = {
  overview: 'Fraud Intelligence Overview',
  scanner: 'AI Job Scanner',
  history: 'Detection History',
  analytics: 'Fraud Analytics & Pattern Explorer',
  models: 'ML Model Insights & ROC Benchmarks',
  dataset: 'Dataset & Batch Scanning Lab',
  reports: 'Job Safety Reports & Exports',
}

export function App() {
  const [activePage, setActivePage] = useState<PageKey>('overview')
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    let active = true
    const poll = () => {
      fetchHealth()
        .then((res) => {
          if (active) setHealth(res)
        })
        .catch(() => {
          if (active) setHealth(null)
        })
    }
    poll()
    return () => {
      active = false
    }
  }, [refreshToken])

  const triggerRefresh = () => setRefreshToken((t) => t + 1)

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#f3f6fb] text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        health={health}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="font-display truncate text-sm font-bold text-slate-900 sm:text-base">
                {PAGE_TITLES[activePage]}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                JobGuard AI · NLP &amp; Rule-Based Employment Scam Verification
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.dataset_loaded ? 'bg-indigo-500 animate-pulse' : 'bg-amber-500 animate-pulse'
              }`}
            />
            <ShieldCheck className="hidden h-3.5 w-3.5 text-indigo-600 sm:block" />
            <span className="font-semibold text-slate-700">
              {health?.dataset_loaded
                ? `${health.total_jobs.toLocaleString()} Jobs · ${health.best_model || 'ML Ready'}`
                : 'Connecting API...'}
            </span>
          </div>
        </header>

        <main
          key={activePage}
          className="animate-page-enter mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8"
        >
          {activePage === 'overview' && (
            <OverviewPage onNavigate={setActivePage} refreshToken={refreshToken} />
          )}
          {activePage === 'scanner' && <JobScannerPage onScanSaved={triggerRefresh} />}
          {activePage === 'history' && (
            <HistoryPage onNavigate={setActivePage} refreshToken={refreshToken} />
          )}
          {activePage === 'analytics' && <FraudAnalyticsPage refreshToken={refreshToken} />}
          {activePage === 'models' && <ModelInsightsPage refreshToken={refreshToken} />}
          {activePage === 'dataset' && <DatasetPage onDatasetChanged={triggerRefresh} />}
          {activePage === 'reports' && <ReportsPage />}
        </main>
      </div>
    </div>
  )
}

export default App
