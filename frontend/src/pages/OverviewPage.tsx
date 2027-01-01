import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Percent,
  ScanSearch,
  ShieldAlert,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { KpiCard } from '../components/KpiCard'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import { fetchDashboardSummary, getErrorMessage } from '../services/api'
import type { DashboardSummary, PageKey } from '../types'
import { formatNumber } from '../utils/format'

const DIST_COLORS = ['#4f46e5', '#d97706', '#e11d48', '#2563eb']

export function OverviewPage({
  onNavigate,
  refreshToken,
}: {
  onNavigate: (page: PageKey) => void
  refreshToken: number
}) {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await fetchDashboardSummary())
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [refreshToken])

  if (loading) return <LoadingState message="Loading fraud intelligence overview..." />
  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) {
    return (
      <EmptyState
        title="Overview Unavailable"
        description="Start the backend API to view job detection analytics."
        actionLabel="Scan a Job"
        onAction={() => onNavigate('scanner')}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Fraud Intelligence Overview
          </h1>
          <p className="text-sm text-slate-500">
            Real-time job posting verification metrics · Dataset:{' '}
            <span className="font-medium text-slate-700">
              {formatNumber(data.dataset_total)} records
            </span>
            {data.best_model && (
              <span className="ml-2 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                Active Model: {data.best_model}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => onNavigate('scanner')}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          Scan Job Posting →
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Total Jobs Analysed"
          value={formatNumber(data.total_jobs_analysed)}
          subtitle="Persisted in SQLite history"
          icon={<ScanSearch className="h-5 w-5" />}
          accent="sky"
        />
        <KpiCard
          title="Genuine Jobs Detected"
          value={formatNumber(data.genuine_jobs_detected)}
          subtitle="Classified Likely Genuine"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="emerald"
        />
        <KpiCard
          title="Suspicious Jobs Detected"
          value={formatNumber(data.suspicious_jobs_detected)}
          subtitle="Potentially Suspicious"
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="amber"
        />
        <KpiCard
          title="High-Risk Jobs"
          value={formatNumber(data.high_risk_jobs)}
          subtitle="Flagged High Risk"
          icon={<ShieldAlert className="h-5 w-5" />}
          accent="rose"
        />
        <KpiCard
          title="Fraud Detection Rate"
          value={`${data.fraud_detection_rate}%`}
          subtitle="Suspicious + High-Risk share"
          icon={<Percent className="h-5 w-5" />}
          accent="rose"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-1 text-base font-semibold text-slate-900">
            Genuine vs Fraudulent Distribution
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            {data.total_jobs_analysed > 0
              ? 'Distribution across scanned job postings'
              : 'Training dataset baseline (scan jobs to populate live scan metrics)'}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.genuine_vs_fraudulent}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {data.genuine_vs_fraudulent.map((_, idx) => (
                    <Cell key={idx} fill={DIST_COLORS[idx % DIST_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-1 text-base font-semibold text-slate-900">
            Detection Trends
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Daily total scans vs flagged suspicious/high-risk postings
          </p>
          {data.weekly_trends.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              No job scans recorded yet. Use Job Scanner to begin tracking trends.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.weekly_trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" name="Total Scans" stroke="#0284c7" strokeWidth={2} />
                  <Line type="monotone" dataKey="suspicious" name="Flagged" stroke="#e11d48" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Rule-Based Risk Distribution
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.risk_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Jobs" radius={[8, 8, 0, 0]}>
                  {data.risk_distribution.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.level === 'High Risk'
                          ? '#e11d48'
                          : entry.level === 'Moderate Risk'
                            ? '#d97706'
                            : '#0d9488'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Common Suspicious Indicators
          </h2>
          {data.common_suspicious_indicators.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-400">
              No suspicious indicators triggered in scan history yet.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.common_suspicious_indicators} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="indicator" width={160} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Occurrences" fill="#d97706" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Analyses */}
      <div className="glass-card rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Recent Job Analyses
          </h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-teal-600 hover:text-teal-500"
          >
            View All History →
          </button>
        </div>
        {data.recent_analyses.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No jobs scanned yet. Click &ldquo;Scan Job Posting&rdquo; to run your first analysis.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Job Title</th>
                  <th className="py-2 pr-3 font-semibold">Company</th>
                  <th className="py-2 pr-3 font-semibold">Prediction</th>
                  <th className="py-2 pr-3 font-semibold">ML Fraud Prob.</th>
                  <th className="py-2 pr-3 font-semibold">Rule Risk Score</th>
                  <th className="py-2 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recent_analyses.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{item.job_title}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{item.company_name}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.prediction === 'High Risk'
                            ? 'bg-rose-50 text-rose-700'
                            : item.prediction === 'Potentially Suspicious'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-teal-50 text-teal-700'
                        }`}
                      >
                        {item.prediction}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-800">
                      {item.fraud_probability}%
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">
                      {item.risk_score}/100 ({item.risk_category})
                    </td>
                    <td className="py-2.5 text-slate-500">{item.created_at.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
