import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Search, Trash2, Eye } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import { deleteHistoryItem, fetchHistory, getErrorMessage } from '../services/api'
import type { JobHistoryItem, PageKey } from '../types'

export function HistoryPage({
  onNavigate,
  refreshToken,
}: {
  onNavigate: (page: PageKey) => void
  refreshToken: number
}) {
  const [items, setItems] = useState<JobHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [predictionFilter, setPredictionFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'newest' | 'fraud_prob' | 'risk_score'>('newest')
  const [selected, setSelected] = useState<JobHistoryItem | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await fetchHistory(200))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [refreshToken])

  const handleDelete = async (id: number) => {
    try {
      await deleteHistoryItem(id)
      setItems((prev) => prev.filter((x) => x.id !== id))
      if (selected?.id === id) setSelected(null)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = items.filter((item) => {
      const matchesSearch =
        !q ||
        item.job_title.toLowerCase().includes(q) ||
        item.company_name.toLowerCase().includes(q)
      const matchesPred = predictionFilter === 'all' || item.prediction === predictionFilter
      return matchesSearch && matchesPred
    })
    if (sortBy === 'fraud_prob') {
      return [...list].sort((a, b) => b.fraud_probability - a.fraud_probability)
    }
    if (sortBy === 'risk_score') {
      return [...list].sort((a, b) => b.risk_score - a.risk_score)
    }
    return list
  }, [items, search, predictionFilter, sortBy])

  if (loading) return <LoadingState message="Loading detection history..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  if (selected) {
    return (
      <div className="space-y-5">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Detection History
        </button>

        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">{selected.job_title}</h1>
              <p className="text-sm text-slate-500">
                {selected.company_name} · Scanned {selected.created_at.slice(0, 19).replace('T', ' ')} UTC · Model: {selected.model_used}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                selected.prediction === 'High Risk'
                  ? 'bg-rose-50 text-rose-700'
                  : selected.prediction === 'Potentially Suspicious'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-teal-50 text-teal-700'
              }`}
            >
              {selected.prediction}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">ML Fraud Probability</p>
              <p className="font-display text-xl font-bold text-slate-900">{selected.fraud_probability}%</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Rule Risk Score</p>
              <p className="font-display text-xl font-bold text-slate-900">{selected.risk_score} / 100</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Risk Level</p>
              <p className="font-display text-xl font-bold text-slate-900">{selected.risk_category}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Submitted Description
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              {selected.submitted_description}
            </p>
          </div>

          {selected.risk_indicators.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Triggered Risk Indicators
              </h3>
              <ul className="mt-2 space-y-1.5">
                {selected.risk_indicators.map((ind, idx) => (
                  <li key={idx} className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs text-slate-800">
                    <strong>{ind.title}:</strong> {ind.explanation}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selected.recommendations.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Safety Recommendations
              </h3>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                {selected.recommendations.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Detection History</h1>
          <p className="text-sm text-slate-500">
            SQLite-persisted log of analyzed job advertisements ({items.length} total).
          </p>
        </div>
        <button
          onClick={() => onNavigate('scanner')}
          className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500"
        >
          + New Job Scan
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No Scan History Yet"
          description="Scanned job postings will appear here automatically."
          actionLabel="Open Job Scanner"
          onAction={() => onNavigate('scanner')}
        />
      ) : (
        <>
          <div className="glass-card grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search job title or company..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <select
              value={predictionFilter}
              onChange={(e) => setPredictionFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All Predictions</option>
              <option value="Likely Genuine">Likely Genuine</option>
              <option value="Potentially Suspicious">Potentially Suspicious</option>
              <option value="High Risk">High Risk</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'fraud_prob' | 'risk_score')}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="fraud_prob">Sort: Highest ML Fraud %</option>
              <option value="risk_score">Sort: Highest Rule Risk Score</option>
            </select>
          </div>

          <div className="glass-card overflow-x-auto rounded-2xl p-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">Job Title</th>
                  <th className="py-2.5 pr-3 font-semibold">Company</th>
                  <th className="py-2.5 pr-3 font-semibold">Prediction</th>
                  <th className="py-2.5 pr-3 font-semibold">ML Fraud %</th>
                  <th className="py-2.5 pr-3 font-semibold">Risk Level</th>
                  <th className="py-2.5 pr-3 font-semibold">Date</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-medium text-slate-900">{item.job_title}</td>
                    <td className="py-3 pr-3 text-slate-600">{item.company_name}</td>
                    <td className="py-3 pr-3">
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
                    <td className="py-3 pr-3 font-semibold text-slate-800">{item.fraud_probability}%</td>
                    <td className="py-3 pr-3 text-slate-700">
                      {item.risk_category} ({item.risk_score})
                    </td>
                    <td className="py-3 pr-3 text-slate-500">{item.created_at.slice(0, 10)}</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelected(item)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-teal-700"
                          title="View full report"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                          title="Delete record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
