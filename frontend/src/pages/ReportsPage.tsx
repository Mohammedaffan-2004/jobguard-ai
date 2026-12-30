import { useEffect, useState } from 'react'
import { BrainCircuit, Download, FileText, History, Printer } from 'lucide-react'
import {
  downloadHistoryCsv,
  downloadMlEvalCsv,
  fetchHistory,
  getErrorMessage,
} from '../services/api'
import type { JobHistoryItem } from '../types'

export function ReportsPage() {
  const [history, setHistory] = useState<JobHistoryItem[]>([])
  const [selectedId, setSelectedId] = useState<number | ''>('')
  const [downloading, setDownloading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    fetchHistory(50)
      .then((list) => {
        setHistory(list)
        if (list.length > 0) setSelectedId(list[0].id)
      })
      .catch(() => setHistory([]))
  }, [])

  const selectedReport = history.find((h) => h.id === selectedId) || null

  const runDownload = async (key: string, file: string, fn: () => Promise<void>) => {
    setDownloading(key)
    setError(null)
    setSuccess(null)
    try {
      await fn()
      setSuccess(`Downloaded ${file} successfully.`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDownloading(null)
    }
  }

  const downloadSafetyReportTxt = () => {
    if (!selectedReport) return
    const lines = [
      'JOBGUARD AI — JOB SAFETY REPORT',
      '==================================================',
      `Job Title:          ${selectedReport.job_title}`,
      `Company Name:       ${selectedReport.company_name}`,
      `Prediction:         ${selectedReport.prediction}`,
      `ML Fraud Prob:      ${selectedReport.fraud_probability}%`,
      `Rule Risk Score:    ${selectedReport.risk_score}/100 (${selectedReport.risk_category})`,
      `Model Used:         ${selectedReport.model_used}`,
      `Analysis Timestamp: ${selectedReport.created_at}`,
      '',
      'RISK INDICATORS:',
      ...(selectedReport.risk_indicators.length
        ? selectedReport.risk_indicators.map((i) => `- [${i.severity.toUpperCase()}] ${i.title}: ${i.explanation}`)
        : ['- None detected']),
      '',
      'SUSPICIOUS / INFLUENTIAL KEYWORDS:',
      ...(selectedReport.suspicious_keywords.length
        ? selectedReport.suspicious_keywords.map((k) => `- ${k.keyword} (${k.impact}, weight=${k.weight})`)
        : ['- None']),
      '',
      'SAFETY RECOMMENDATIONS:',
      ...selectedReport.recommendations.map((r) => `- ${r}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `job_safety_report_${selectedReport.id}.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    setSuccess(`Downloaded job_safety_report_${selectedReport.id}.txt`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Job Safety Reports &amp; Exports
        </h1>
        <p className="text-sm text-slate-500">
          Generate printable/downloadable job safety reports and export CSV analytics.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          {success}
        </div>
      )}

      {/* CSV Export Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="glass-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <History className="h-5 w-5" />
            </div>
            <h2 className="font-display mt-3 text-base font-semibold text-slate-900">
              Detection History CSV
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Export all scanned jobs, ML fraud probabilities, risk scores, and indicators.
            </p>
          </div>
          <button
            onClick={() => runDownload('hist', 'jobguard_scan_history.csv', downloadHistoryCsv)}
            disabled={downloading === 'hist'}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading === 'hist' ? 'Downloading...' : 'Download History CSV'}
          </button>
        </div>

        <div className="glass-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <h2 className="font-display mt-3 text-base font-semibold text-slate-900">
              ML Model Evaluation CSV
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Export Accuracy, Precision, Recall, F1-Score, and ROC-AUC for all 4 classifiers.
            </p>
          </div>
          <button
            onClick={() => runDownload('ml', 'jobguard_ml_evaluation.csv', downloadMlEvalCsv)}
            disabled={downloading === 'ml'}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading === 'ml' ? 'Downloading...' : 'Download ML Evaluation CSV'}
          </button>
        </div>
      </div>

      {/* Individual Job Safety Report */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-600" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Individual Job Safety Report
            </h2>
          </div>
          {history.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              >
                {history.map((h) => (
                  <option key={h.id} value={h.id}>
                    #{h.id} — {h.job_title} ({h.prediction})
                  </option>
                ))}
              </select>
              <button
                onClick={downloadSafetyReportTxt}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Download Report
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" /> Print Report
              </button>
            </div>
          )}
        </div>

        {!selectedReport ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Scan a job posting first to generate an individual Job Safety Report.
          </p>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4 text-xs">
            <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {selectedReport.job_title}
                </h3>
                <p className="text-slate-600">
                  Company: {selectedReport.company_name} · Model: {selectedReport.model_used}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-900">{selectedReport.prediction}</p>
                <p className="text-slate-500">
                  ML Prob: {selectedReport.fraud_probability}% · Risk: {selectedReport.risk_score}/100
                </p>
              </div>
            </div>
            <div>
              <p className="font-semibold text-slate-700">Risk Indicators:</p>
              <ul className="mt-1 list-disc pl-4 text-slate-600">
                {selectedReport.risk_indicators.length
                  ? selectedReport.risk_indicators.map((i, idx) => (
                      <li key={idx}>
                        <strong>{i.title}:</strong> {i.explanation}
                      </li>
                    ))
                  : <li>No heuristic red flags triggered.</li>}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-700">Safety Recommendations:</p>
              <ul className="mt-1 list-disc pl-4 text-slate-600">
                {selectedReport.recommendations.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
