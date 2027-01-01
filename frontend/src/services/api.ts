import axios from 'axios'
import type {
  BatchScanResponse,
  DashboardSummary,
  DatasetInfoResponse,
  DatasetValidationReport,
  FraudAnalyticsResponse,
  HealthResponse,
  JobHistoryItem,
  JobScanRequest,
  JobScanResponse,
  MultiModelEvaluationResponse,
} from '../types'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000,
})

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (error.message) return error.message
  }
  if (error instanceof Error) return error.message
  return 'An unexpected error occurred.'
}

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await api.get<HealthResponse>('/health')
  return data
}

export async function fetchDatasetInfo(): Promise<DatasetInfoResponse> {
  const { data } = await api.get<DatasetInfoResponse>('/dataset/info')
  return data
}

export async function validateDatasetFile(file: File): Promise<DatasetValidationReport> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post<DatasetValidationReport>('/dataset/validate', formData)
  return data
}

export async function uploadDatasetFile(file: File): Promise<DatasetValidationReport> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post<DatasetValidationReport>('/dataset/upload', formData)
  return data
}

export async function resetDefaultDataset(): Promise<HealthResponse> {
  const { data } = await api.post<HealthResponse>('/dataset/reset')
  return data
}

export async function scanJob(payload: JobScanRequest): Promise<JobScanResponse> {
  const { data } = await api.post<JobScanResponse>('/scan/job', payload)
  return data
}

export async function scanBatchCsv(file: File): Promise<BatchScanResponse> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post<BatchScanResponse>('/scan/batch', formData)
  return data
}

export async function fetchHistory(limit = 100): Promise<JobHistoryItem[]> {
  const { data } = await api.get<JobHistoryItem[]>('/history', { params: { limit } })
  return data
}

export async function fetchHistoryItem(id: number): Promise<JobHistoryItem> {
  const { data } = await api.get<JobHistoryItem>(`/history/${id}`)
  return data
}

export async function deleteHistoryItem(id: number): Promise<void> {
  await api.delete(`/history/${id}`)
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await api.get<DashboardSummary>('/dashboard/summary')
  return data
}

export async function fetchFraudAnalytics(): Promise<FraudAnalyticsResponse> {
  const { data } = await api.get<FraudAnalyticsResponse>('/analytics/fraud')
  return data
}

export async function trainClassificationModels(payload: {
  test_size: number
  max_features: number
}): Promise<MultiModelEvaluationResponse> {
  const { data } = await api.post<MultiModelEvaluationResponse>('/ml/classification/train', payload)
  return data
}

export async function fetchClassificationResults(): Promise<MultiModelEvaluationResponse> {
  const { data } = await api.get<MultiModelEvaluationResponse>('/ml/classification/results')
  return data
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function downloadTemplateCsv(): Promise<void> {
  const res = await api.get('/dataset/template.csv', { responseType: 'blob' })
  triggerBlobDownload(res.data, 'jobguard_sample_template.csv')
}

export async function downloadHistoryCsv(): Promise<void> {
  const res = await api.get('/reports/history.csv', { responseType: 'blob' })
  triggerBlobDownload(res.data, 'jobguard_scan_history.csv')
}

export async function downloadMlEvalCsv(): Promise<void> {
  const res = await api.get('/reports/ml_evaluation.csv', { responseType: 'blob' })
  triggerBlobDownload(res.data, 'jobguard_ml_evaluation.csv')
}
