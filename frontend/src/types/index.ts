export interface HealthResponse {
  status: string
  service: string
  version: string
  dataset_loaded: boolean
  dataset_name: string
  total_jobs: number
  best_model: string | null
  models_trained: boolean
}

export interface DatasetValidationReport {
  filename: string
  is_valid: boolean
  row_count: number
  column_count: number
  columns: string[]
  missing_required_columns: string[]
  missing_values: Record<string, number>
  total_missing_cells: number
  duplicate_rows: number
  genuine_count: number
  fraudulent_count: number
  warnings: string[]
  errors: string[]
  preview: Record<string, unknown>[]
}

export interface DatasetInfoResponse {
  dataset_name: string
  source_note: string
  total_jobs: number
  genuine_count: number
  fraudulent_count: number
  missing_values: Record<string, number>
  duplicate_rows: number
  columns: string[]
  last_updated: string
  preview: Record<string, unknown>[]
}

export interface RiskIndicator {
  code: string
  title: string
  severity: 'high' | 'medium' | 'low'
  explanation: string
}

export interface KeywordContribution {
  keyword: string
  weight: number
  impact: 'suspicious' | 'genuine'
}

export interface JobScanRequest {
  title: string
  company_name: string
  company_profile: string
  location: string
  employment_type: string
  required_experience: string
  salary_range: string
  description: string
  requirements: string
  benefits: string
  application_instructions: string
  contact_info: string
  has_company_logo: boolean
  has_questions: boolean
  telecommuting: boolean
  has_salary_info: boolean
}

export interface JobScanResponse {
  id: number | null
  job_title: string
  company_name: string
  prediction: 'Likely Genuine' | 'Potentially Suspicious' | 'High Risk'
  fraud_probability: number
  genuine_probability: number
  risk_score: number
  risk_category: 'Low Risk' | 'Moderate Risk' | 'High Risk'
  suspicious_indicators: RiskIndicator[]
  positive_indicators: string[]
  important_keywords: KeywordContribution[]
  recommendations: string[]
  model_used: string
  disclaimer: string
  created_at: string
}

export interface JobHistoryItem {
  id: number
  job_title: string
  company_name: string
  submitted_description: string
  prediction: string
  fraud_probability: number
  risk_score: number
  risk_category: string
  risk_indicators: RiskIndicator[]
  suspicious_keywords: KeywordContribution[]
  positive_indicators: string[]
  recommendations: string[]
  model_used: string
  created_at: string
}

export interface DashboardSummary {
  total_jobs_analysed: number
  genuine_jobs_detected: number
  suspicious_jobs_detected: number
  high_risk_jobs: number
  fraud_detection_rate: number
  genuine_vs_fraudulent: { category: string; count: number }[]
  weekly_trends: { date: string; total: number; suspicious: number; genuine: number }[]
  risk_distribution: { level: string; count: number }[]
  common_suspicious_indicators: { indicator: string; count: number }[]
  recent_analyses: JobHistoryItem[]
  dataset_total: number
  models_trained: boolean
  best_model: string | null
}

export interface FraudAnalyticsResponse {
  dataset_distribution: { category: string; count: number }[]
  scanned_distribution: { category: string; count: number }[]
  risk_level_distribution: { level: string; count: number }[]
  analysis_trends: { date: string; total: number; suspicious: number }[]
  frequent_suspicious_phrases: { phrase: string; count: number }[]
  company_completeness: { metric: string; genuine_pct: number; fraudulent_pct: number }[]
  description_length_stats: { category: string; avg_length: number; median_length: number }[]
  total_dataset_jobs: number
  total_scanned_jobs: number
}

export interface ModelEvaluationItem {
  model_name: string
  model_key: string
  accuracy: number
  precision: number
  recall: number
  f1_score: number
  roc_auc: number
  confusion_matrix: number[][]
  roc_curve?: { fpr: number; tpr: number }[]
  is_best: boolean
}

export interface BatchScanItem {
  row_index: number
  title: string
  company_name: string
  prediction: 'Likely Genuine' | 'Potentially Suspicious' | 'High Risk'
  fraud_probability: number
  risk_score: number
  risk_category: 'Low Risk' | 'Moderate Risk' | 'High Risk'
}

export interface BatchScanResponse {
  filename: string
  total_rows: number
  likely_genuine_count: number
  suspicious_count: number
  high_risk_count: number
  model_used: string
  results: BatchScanItem[]
}

export interface MultiModelEvaluationResponse {
  dataset_name: string
  total_samples: number
  train_samples: number
  test_samples: number
  target_classes: string[]
  best_model: string
  selection_rationale: string
  models: ModelEvaluationItem[]
  top_fraud_keywords: { keyword: string; weight: number }[]
  top_genuine_keywords: { keyword: string; weight: number }[]
  leakage_note: string
  trained_at: string
}

export type PageKey =
  | 'overview'
  | 'scanner'
  | 'history'
  | 'analytics'
  | 'models'
  | 'dataset'
  | 'reports'
