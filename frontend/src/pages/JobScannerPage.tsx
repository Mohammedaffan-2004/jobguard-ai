import React, { useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { getErrorMessage, scanJob } from '../services/api'
import type { JobScanRequest, JobScanResponse } from '../types'

const INITIAL_FORM: JobScanRequest = {
  title: '',
  company_name: '',
  company_profile: '',
  location: '',
  employment_type: 'Full-time',
  required_experience: 'Mid-Senior level',
  salary_range: '',
  description: '',
  requirements: '',
  benefits: '',
  application_instructions: '',
  contact_info: '',
  has_company_logo: true,
  has_questions: false,
  telecommuting: false,
  has_salary_info: false,
}

const SAMPLE_GENUINE: JobScanRequest = {
  title: 'Software Engineer – Backend Services',
  company_name: 'CloudScale Technologies Pvt. Ltd.',
  company_profile:
    'CloudScale Technologies is an enterprise SaaS engineering firm founded in 2016, building distributed cloud observability tools for Fortune 500 teams across Bengaluru and Austin.',
  location: 'Bengaluru, India (Hybrid)',
  employment_type: 'Full-time',
  required_experience: 'Associate / Mid-level (2–4 years)',
  salary_range: '12,00,000 - 16,00,000 INR/year',
  description:
    'We are looking for a Backend Software Engineer to design, build, and maintain scalable Python and FastAPI microservices. You will collaborate with product managers, write unit and integration tests, review pull requests, and optimize PostgreSQL queries.',
  requirements:
    'B.Tech/MCA in Computer Science, 2+ years of Python/FastAPI or Django experience, solid understanding of REST APIs, SQL databases, Docker, and Git workflows.',
  benefits:
    'Comprehensive health insurance, annual learning stipend, paid parental leave, provident fund, and flexible hybrid schedule.',
  application_instructions: 'Apply via our official careers portal at careers.cloudscale.example.com.',
  contact_info: 'talent@cloudscale.example.com',
  has_company_logo: true,
  has_questions: true,
  telecommuting: false,
  has_salary_info: true,
}

const SAMPLE_SUSPICIOUS: JobScanRequest = {
  title: 'Urgent Data Entry / Work From Home – Earn $2500 Weekly No Experience',
  company_name: '',
  company_profile: '',
  location: 'Remote / Anywhere',
  employment_type: 'Part-time',
  required_experience: 'Not Applicable',
  salary_range: '$2500/week',
  description:
    'Urgent hiring! Immediate start with no interview required. Work 1 hour per day from home and earn unlimited income. Limited slots available, apply within 24 hours. A refundable registration fee and security deposit of $49 is required for training kit setup. Send bank account details and Aadhaar/SSN copy to confirm instant offer.',
  requirements: 'No experience needed. Anyone with a smartphone can join today.',
  benefits: 'Guaranteed job, daily cash payouts via wire transfer.',
  application_instructions: 'Message HR Manager immediately on WhatsApp +1-555-0199 or email hr.fastjobs99@gmail.com.',
  contact_info: 'hr.fastjobs99@gmail.com | WhatsApp +1-555-0199',
  has_company_logo: false,
  has_questions: false,
  telecommuting: true,
  has_salary_info: true,
}

export function JobScannerPage({ onScanSaved }: { onScanSaved?: () => void }) {
  const [form, setForm] = useState<JobScanRequest>(INITIAL_FORM)
  const [result, setResult] = useState<JobScanResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.title.trim().length < 2) {
      setError('Please enter a valid Job Title (at least 2 characters).')
      return
    }
    if (form.description.trim().length < 10) {
      setError('Please paste a Job Description (at least 10 characters).')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await scanJob(form)
      setResult(res)
      onScanSaved?.()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const badgeStyle =
    result?.prediction === 'High Risk'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : result?.prediction === 'Potentially Suspicious'
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-teal-200 bg-teal-50 text-teal-700'

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Job Scanner</h1>
          <p className="text-sm text-slate-500">
            Paste a job advertisement to run NLP fraud probability classification and rule-based risk analysis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setForm(SAMPLE_GENUINE)
              setError(null)
            }}
            className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
          >
            Load Sample Genuine Job
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(SAMPLE_SUSPICIOUS)
              setError(null)
            }}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Load Sample Suspicious Job
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form onSubmit={handleSubmit} className="glass-card space-y-4 rounded-2xl p-6 xl:col-span-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Job Advertisement Details
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inp-title" className="text-xs font-medium text-slate-600">
                Job Title *
              </label>
              <input
                id="inp-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Data Analyst"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inp-company" className="text-xs font-medium text-slate-600">
                Company Name
              </label>
              <input
                id="inp-company"
                type="text"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="e.g. Acme Corp"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Job Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Bengaluru / Remote"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Employment Type</label>
              <select
                value={form.employment_type}
                onChange={(e) => setForm({ ...form, employment_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
                <option value="Temporary">Temporary</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Required Experience</label>
              <input
                type="text"
                value={form.required_experience}
                onChange={(e) => setForm({ ...form, required_experience: e.target.value })}
                placeholder="e.g. 2-4 years"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Salary Range</label>
              <input
                type="text"
                value={form.salary_range}
                onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                placeholder="e.g. $70,000 - $90,000"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inp-desc" className="text-xs font-medium text-slate-600">
              Job Description (Paste Complete Job Advertisement) *
            </label>
            <textarea
              id="inp-desc"
              rows={5}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Paste the complete job description, responsibilities, and offer details..."
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-600">Company Profile</label>
              <textarea
                rows={2}
                value={form.company_profile}
                onChange={(e) => setForm({ ...form, company_profile: e.target.value })}
                placeholder="About the company..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Job Requirements</label>
              <textarea
                rows={2}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                placeholder="Skills, education, certifications..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Benefits</label>
              <input
                type="text"
                value={form.benefits}
                onChange={(e) => setForm({ ...form, benefits: e.target.value })}
                placeholder="Health insurance, PTO, etc."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Contact Information</label>
              <input
                type="text"
                value={form.contact_info}
                onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
                placeholder="Recruiter email / phone / portal"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Application Instructions</label>
            <input
              type="text"
              value={form.application_instructions}
              onChange={(e) => setForm({ ...form, application_instructions: e.target.value })}
              placeholder="How candidates are asked to apply..."
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.has_company_logo}
                onChange={(e) => setForm({ ...form, has_company_logo: e.target.checked })}
                className="accent-teal-600"
              />
              Company Logo Available
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.has_questions}
                onChange={(e) => setForm({ ...form, has_questions: e.target.checked })}
                className="accent-teal-600"
              />
              Screening Questions
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.telecommuting}
                onChange={(e) => setForm({ ...form, telecommuting: e.target.checked })}
                className="accent-teal-600"
              />
              Telecommuting / Remote
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.has_salary_info}
                onChange={(e) => setForm({ ...form, has_salary_info: e.target.checked })}
                className="accent-teal-600"
              />
              Salary Info Available
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:opacity-50"
          >
            <ScanSearch className="h-4 w-4" />
            {loading ? 'Analyzing Job Posting...' : 'Analyze Job Posting'}
          </button>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {error}
            </div>
          )}
        </form>

        {/* Result Panel */}
        <div className="glass-card rounded-2xl p-6 xl:col-span-6">
          {!result ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center text-slate-500">
              <Sparkles className="h-10 w-10 text-teal-600/70" />
              <p className="mt-3 max-w-sm text-sm">
                Fill in the job posting details or load a sample advertisement, then click{' '}
                <strong className="text-slate-900">Analyze Job Posting</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Predicted Classification
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {result.prediction}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Model: {result.model_used} · {result.created_at.slice(0, 19).replace('T', ' ')} UTC
                  </p>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyle}`}>
                  {result.risk_category}
                </span>
              </div>

              {/* Separate ML Probability vs Rule-Based Risk Score */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">ML Fraud Probability</span>
                    <span className="font-bold text-slate-900">{result.fraud_probability}%</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        result.fraud_probability >= 65
                          ? 'bg-rose-500'
                          : result.fraud_probability >= 30
                            ? 'bg-amber-500'
                            : 'bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(100, result.fraud_probability)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Calibrated NLP classifier output (Genuine: {result.genuine_probability}%)
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">Rule-Based Risk Score</span>
                    <span className="font-bold text-slate-900">{result.risk_score} / 100</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        result.risk_score >= 55
                          ? 'bg-rose-500'
                          : result.risk_score >= 25
                            ? 'bg-amber-500'
                            : 'bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(100, result.risk_score)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Heuristic red-flag score (separate from ML probability)
                  </p>
                </div>
              </div>

              {/* Suspicious Indicators */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Suspicious Indicators ({result.suspicious_indicators.length})
                </h3>
                {result.suspicious_indicators.length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-500">No rule-based red flags detected.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {result.suspicious_indicators.map((ind) => (
                      <li
                        key={ind.code}
                        className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-rose-800">
                          {ind.severity === 'high' ? (
                            <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          )}
                          <span>{ind.title}</span>
                          <span className="ml-auto rounded bg-white px-1.5 py-0.5 text-[10px] uppercase text-rose-700">
                            {ind.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-700">{ind.explanation}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Important Keywords */}
              {result.important_keywords.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Influential Keywords (TF-IDF Weights)
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.important_keywords.map((kw, i) => (
                      <span
                        key={i}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          kw.impact === 'suspicious'
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : 'border-teal-200 bg-teal-50 text-teal-700'
                        }`}
                      >
                        <FileWarning className="h-3 w-3" />
                        {kw.keyword} ({kw.weight.toFixed(2)})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Positive Indicators */}
              {result.positive_indicators.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Positive Completeness Signals
                  </h3>
                  <ul className="mt-1.5 space-y-1">
                    {result.positive_indicators.map((p, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendations */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Safety Recommendations
                </h3>
                <ul className="mt-1.5 space-y-1">
                  {result.recommendations.map((r, i) => (
                    <li
                      key={i}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                    >
                      • {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{result.disclaimer}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
