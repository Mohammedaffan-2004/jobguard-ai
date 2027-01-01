import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react'
import { ErrorState, LoadingState } from '../components/StateViews'
import {
  downloadTemplateCsv,
  fetchDatasetInfo,
  getErrorMessage,
  resetDefaultDataset,
  scanBatchCsv,
  uploadDatasetFile,
  validateDatasetFile,
} from '../services/api'
import type { BatchScanResponse, DatasetInfoResponse, DatasetValidationReport } from '../types'
import { formatNumber } from '../utils/format'

export function DatasetPage({ onDatasetChanged }: { onDatasetChanged: () => void }) {
  const [info, setInfo] = useState<DatasetInfoResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [report, setReport] = useState<DatasetValidationReport | null>(null)
  const [batchFile, setBatchFile] = useState<File | null>(null)
  const [batchResult, setBatchResult] = useState<BatchScanResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadInfo = async () => {
    setLoading(true)
    setError(null)
    try {
      setInfo(await fetchDatasetInfo())
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInfo()
  }, [])

  const handleValidate = async () => {
    if (!selectedFile) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      setReport(await validateDatasetFile(selectedFile))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const res = await uploadDatasetFile(selectedFile)
      setReport(res)
      if (res.is_valid) {
        setMessage(`Loaded "${res.filename}" (${res.row_count} records) and retrained ML models.`)
        await loadInfo()
        onDatasetChanged()
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleReset = async () => {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await resetDefaultDataset()
      setReport(null)
      setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setMessage('Restored default EMSCAD job postings dataset.')
      await loadInfo()
      onDatasetChanged()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleBatchScan = async () => {
    if (!batchFile) return
    setBusy(true)
    setError(null)
    try {
      setBatchResult(await scanBatchCsv(batchFile))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingState message="Loading dataset metadata..." />
  if (error && !info) return <ErrorState message={error} onRetry={loadInfo} />

  const missingTotal = info
    ? Object.values(info.missing_values).reduce((acc, v) => acc + v, 0)
    : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Dataset Management</h1>
          <p className="text-sm text-slate-500">
            Inspect the active employment scam dataset, validate schemas, or upload custom CSVs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={downloadTemplateCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Sample CSV Template
          </button>
          <button
            onClick={handleReset}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset Default Dataset
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {info && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="glass-card rounded-2xl p-4">
            <p className="text-xs text-slate-500">Total Records</p>
            <p className="font-display mt-1 text-2xl font-bold text-slate-900">
              {formatNumber(info.total_jobs)}
            </p>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <p className="text-xs text-slate-500">Genuine (0)</p>
            <p className="font-display mt-1 text-2xl font-bold text-indigo-600">
              {formatNumber(info.genuine_count)}
            </p>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <p className="text-xs text-slate-500">Fraudulent (1)</p>
            <p className="font-display mt-1 text-2xl font-bold text-rose-600">
              {formatNumber(info.fraudulent_count)}
            </p>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <p className="text-xs text-slate-500">Missing Cells (Raw)</p>
            <p className="font-display mt-1 text-2xl font-bold text-amber-600">
              {formatNumber(missingTotal)}
            </p>
          </div>
          <div className="glass-card rounded-2xl p-4">
            <p className="text-xs text-slate-500">Duplicates Removed</p>
            <p className="font-display mt-1 text-2xl font-bold text-slate-900">
              {formatNumber(info.duplicate_rows)}
            </p>
          </div>
        </div>
      )}

      {/* Upload & Validate */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-indigo-600" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Upload Custom Job Postings CSV
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Required columns: <code className="rounded bg-slate-100 px-1.5 py-0.5">title</code>,{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">description</code>,{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">fraudulent</code> (0 or 1).
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={(e) => {
              setSelectedFile(e.target.files?.[0] || null)
              setReport(null)
            }}
            className="text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          />
          <button
            onClick={handleValidate}
            disabled={!selectedFile || busy}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Validate Schema
          </button>
          <button
            onClick={handleUpload}
            disabled={!selectedFile || busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" /> Upload &amp; Retrain
          </button>
        </div>

      {/* Batch CSV Job Scanner */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Batch CSV Job Scanner
            </h2>
            <p className="text-xs text-slate-500">
              Scan up to 200 job postings at once (<code className="rounded bg-slate-100 px-1">title</code>,{' '}
              <code className="rounded bg-slate-100 px-1">description</code>) without altering the training dataset.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="file"
            accept=".csv"
            onChange={(e) => {
              setBatchFile(e.target.files?.[0] || null)
              setBatchResult(null)
            }}
            className="text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
          />
          <button
            onClick={handleBatchScan}
            disabled={!batchFile || busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" /> Run Batch Scan
          </button>
        </div>
        {batchResult && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                Total: {batchResult.total_rows}
              </span>
              <span className="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">
                Likely Genuine: {batchResult.likely_genuine_count}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-700">
                Suspicious: {batchResult.suspicious_count}
              </span>
              <span className="rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-700">
                High Risk: {batchResult.high_risk_count}
              </span>
            </div>
            <div className="max-h-64 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Job Title</th>
                    <th className="px-3 py-2">Company</th>
                    <th className="px-3 py-2">ML Verdict</th>
                    <th className="px-3 py-2">Fraud %</th>
                    <th className="px-3 py-2">Rule Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batchResult.results.map((r) => (
                    <tr key={r.row_index}>
                      <td className="px-3 py-2 text-slate-400">{r.row_index}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{r.title}</td>
                      <td className="px-3 py-2 text-slate-600">{r.company_name}</td>
                      <td className="px-3 py-2 font-semibold">{r.prediction}</td>
                      <td className="px-3 py-2 tabular-nums">{r.fraud_probability}%</td>
                      <td className="px-3 py-2 tabular-nums">{r.risk_score}/100</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

        {report && (
          <div
            className={`rounded-xl border p-4 text-xs ${
              report.is_valid
                ? 'border-teal-200 bg-teal-50/60 text-teal-900'
                : 'border-rose-200 bg-rose-50/60 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {report.is_valid ? (
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-600" />
              )}
              <span>
                {report.filename}: {report.is_valid ? 'Valid Job Dataset' : 'Validation Failed'} (
                {report.row_count} rows, {report.genuine_count} genuine, {report.fraudulent_count} fraudulent)
              </span>
            </div>
            {report.warnings.map((w, i) => (
              <p key={i} className="mt-1 flex items-center gap-1 text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" /> {w}
              </p>
            ))}
            {report.errors.map((er, i) => (
              <p key={i} className="mt-1 text-rose-700">
                • {er}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Preview Table */}
      {info && info.preview.length > 0 && (
        <div className="glass-card overflow-x-auto rounded-2xl p-5">
          <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
            Dataset Preview (First 12 Records)
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Title</th>
                <th className="py-2 pr-3 font-semibold">Location</th>
                <th className="py-2 pr-3 font-semibold">Salary</th>
                <th className="py-2 pr-3 font-semibold">Logo</th>
                <th className="py-2 font-semibold">Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {info.preview.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-3 font-medium text-slate-900">{String(row.title || '')}</td>
                  <td className="py-2 pr-3 text-slate-600">{String(row.location || '—')}</td>
                  <td className="py-2 pr-3 text-slate-600">{String(row.salary_range || '—')}</td>
                  <td className="py-2 pr-3">{Number(row.has_company_logo) ? 'Yes' : 'No'}</td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        Number(row.fraudulent) === 1
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-teal-50 text-teal-700'
                      }`}
                    >
                      {Number(row.fraudulent) === 1 ? 'Fraudulent (1)' : 'Genuine (0)'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
