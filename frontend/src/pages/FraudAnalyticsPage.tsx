import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ErrorState, LoadingState } from '../components/StateViews'
import { fetchFraudAnalytics, getErrorMessage } from '../services/api'
import type { FraudAnalyticsResponse } from '../types'
import { formatNumber } from '../utils/format'

const PIE_COLORS = ['#4f46e5', '#e11d48', '#d97706']

export function FraudAnalyticsPage({ refreshToken }: { refreshToken: number }) {
  const [data, setData] = useState<FraudAnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await fetchFraudAnalytics())
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [refreshToken])

  if (loading) return <LoadingState message="Loading fraud analytics..." />
  if (error || !data) return <ErrorState message={error || 'Analytics unavailable.'} onRetry={load} />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Fraud Analytics &amp; Pattern Explorer
        </h1>
        <p className="text-sm text-slate-500">
          Exploratory analysis across {formatNumber(data.total_dataset_jobs)} dataset records and{' '}
          {formatNumber(data.total_scanned_jobs)} user scans.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Dataset: Genuine vs Fraudulent Jobs
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.dataset_distribution}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={3}
                  isAnimationActive={false}
                >
                  {data.dataset_distribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Company Information Completeness (%)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.company_completeness}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="metric" interval={0} tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="genuine_pct" name="Genuine %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="fraudulent_pct" name="Fraudulent %" fill="#e11d48" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Frequently Detected Suspicious Phrases
          </h2>
          {data.frequent_suspicious_phrases.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">
              Train models or scan jobs to populate suspicious phrase analytics.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.frequent_suspicious_phrases} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="phrase" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Signal Weight / Count" fill="#d97706" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Job Description Length Patterns (Characters)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.description_length_stats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="avg_length" name="Average Length" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="median_length" name="Median Length" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
