import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import * as api from '../services/api'

vi.mock('../services/api', async () => {
  const actual = await vi.importActual<typeof import('../services/api')>('../services/api')
  return {
    ...actual,
    fetchHealth: vi.fn(),
    fetchDashboardSummary: vi.fn(),
    scanJob: vi.fn(),
  }
})

describe('JobGuard AI Frontend', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.fetchHealth).mockResolvedValue({
      status: 'ok',
      service: 'JobGuard AI API',
      version: '1.0.0',
      dataset_loaded: true,
      dataset_name: 'EMSCAD',
      total_jobs: 17880,
      best_model: 'Logistic Regression',
      models_trained: true,
    })
    vi.mocked(api.fetchDashboardSummary).mockResolvedValue({
      total_jobs_analysed: 12,
      genuine_jobs_detected: 8,
      suspicious_jobs_detected: 2,
      high_risk_jobs: 2,
      fraud_detection_rate: 33.3,
      genuine_vs_fraudulent: [
        { category: 'Likely Genuine', count: 8 },
        { category: 'Potentially Suspicious', count: 2 },
        { category: 'High Risk', count: 2 },
      ],
      weekly_trends: [{ date: '2026-12-30', total: 12, suspicious: 4, genuine: 8 }],
      risk_distribution: [{ level: 'Low Risk', count: 8 }],
      common_suspicious_indicators: [{ indicator: 'Upfront Fee', count: 2 }],
      recent_analyses: [],
      dataset_total: 17880,
      models_trained: true,
      best_model: 'Logistic Regression',
    })
  })

  it('renders Fraud Intelligence Overview KPIs', async () => {
    render(<App />)
    await waitFor(() => {
      expect(screen.getByText('Fraud Intelligence Overview')).toBeInTheDocument()
    })
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('33.3%')).toBeInTheDocument()
  })

  it('navigates to Job Scanner, submits sample suspicious job, and displays risk analysis', async () => {
    const user = userEvent.setup()
    vi.mocked(api.scanJob).mockResolvedValue({
      id: 1,
      job_title: 'Urgent Data Entry',
      company_name: 'Not Specified',
      prediction: 'High Risk',
      fraud_probability: 88.5,
      genuine_probability: 11.5,
      risk_score: 75,
      risk_category: 'High Risk',
      suspicious_indicators: [
        {
          code: 'UPFRONT_FEE',
          title: 'Upfront Fee or Payment Request',
          severity: 'high',
          explanation: 'Mentions registration fee.',
        },
      ],
      positive_indicators: [],
      important_keywords: [{ keyword: 'registration fee', weight: 1.42, impact: 'suspicious' }],
      recommendations: ['Never pay upfront fees.'],
      model_used: 'Logistic Regression',
      disclaimer: 'AI Advisory Notice',
      created_at: '2026-12-30T12:00:00Z',
    })

    render(<App />)
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Fraud Intelligence Overview' })).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /Job Scanner/i }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'AI Job Scanner' })).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /Load Sample Suspicious Job/i }))
    await user.click(screen.getByRole('button', { name: /Analyze Job Posting/i }))

    await waitFor(() => expect(screen.getByText('88.5%')).toBeInTheDocument())
    expect(screen.getByText('75 / 100')).toBeInTheDocument()
    expect(screen.getByText('Upfront Fee or Payment Request')).toBeInTheDocument()
  })

  it('displays API error message when job scan fails', async () => {
    const user = userEvent.setup()
    vi.mocked(api.scanJob).mockRejectedValue(new Error('Backend unavailable'))

    render(<App />)
    await waitFor(() => expect(screen.getByText('Fraud Intelligence Overview')).toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: /Job Scanner/i }))
    await user.click(screen.getByRole('button', { name: /Load Sample Genuine Job/i }))
    await user.click(screen.getByRole('button', { name: /Analyze Job Posting/i }))

    await waitFor(() => expect(screen.getByText('Backend unavailable')).toBeInTheDocument())
  })
})
