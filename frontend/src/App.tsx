import { useEffect, useState } from 'react'
import { TopNav } from './layout/TopNav'
import { DatasetPage } from './pages/DatasetPage'
import { FraudAnalyticsPage } from './pages/FraudAnalyticsPage'
import { HistoryPage } from './pages/HistoryPage'
import { JobScannerPage } from './pages/JobScannerPage'
import { ModelInsightsPage } from './pages/ModelInsightsPage'
import { OverviewPage } from './pages/OverviewPage'
import { ReportsPage } from './pages/ReportsPage'
import { fetchHealth } from './services/api'
import type { HealthResponse, PageKey } from './types'

export function App() {
  const [activePage, setActivePage] = useState<PageKey>('overview')
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)

  useEffect(() => {
    fetchHealth().then(setHealth).catch(() => setHealth(null))
  }, [refreshToken])

  const triggerRefresh = () => setRefreshToken((t) => t + 1)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopNav activePage={activePage} onNavigate={setActivePage} health={health} />

      <main
        key={activePage}
        className="animate-page-enter mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8"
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
  )
}

export default App
