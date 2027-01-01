import React, { useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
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

function FraudGauge({ probability }: { probability: number }) {
  const clamped = Math.max(0, Math.min(100, probability))
  const r = 46
  const circ = Math.PI * r
  const offset = circ - (clamped / 100) * circ
  const stroke =
    clamped >= 65 ? '#e11d48' : clamped >= 30 ? '#d97706' : '#4f46e5'

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 68" className="w-36 overflow-visible">
        <path
          d="M 14 60 A 46 46 0 0 1 106 60"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 14 60 A 46 46 0 0 1 106 60"
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="font-display tabular-nums -mt-5 text-2xl font-extrabold text-slate-900">
        {clamped}%
      </span>
      <span className="text-[11px] font-medium text-slate-500">ML Fraud Probability</span>
    </div>
  )
}

export function JobScannerPage({ onScanSaved }: { onScanSaved?: () => void }) {
  const [mode, setMode] = useState<'detailed' | 'quick'>('detailed')
  const [rawPaste, setRawPaste] = useState('')
  const [form, setForm] = useState<JobScanRequest>(INITIAL_FORM)
  const [result, setResult] = useState<JobScanResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleQuickExtractAndScan = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = rawPaste.trim()
    if (text.length < 15) {
      setError('Please paste a complete job advertisement (at least 15 characters).')
      return
    }
    const firstLine = text.split(/\r?\n/)[0].trim().slice(0, 140) || 'Pasted Job Posting'
    const emailMatch = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i)
    const salaryMatch = text.match(/(\$|₹|INR|USD)\s?\d[\d,]*(?:\s*-\s*(\$|₹|INR|USD)?\s?\d[\d,]*)?(?:\s*(?:\/|\s*per\s*)(?:year|month|week|day|hr|hour))?/i)
    const extracted: JobScanRequest = {
      ...INITIAL_FORM,
      title: firstLine,
      description: text,
      contact_info: emailMatch ? emailMatch[0] : '',
      salary_range: salaryMatch ? salaryMatch[0] : '',
      has_salary_info: Boolean(salaryMatch),
      telecommuting: /\b(remote|work from home|wfh|telecommut)/i.test(text),
      has_company_logo: false,
    }
    setLoading(true)
    setError(null)
    try {
      const res = await scanJob(extracted)
      setResult(res)
      onScanSaved?.()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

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
        : 'border-indigo-200 bg-indigo-50 text-indigo-700'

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
              setMode('detailed')
              setForm(SAMPLE_GENUINE)
              setError(null)
            }}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Load Sample Genuine Job
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('detailed')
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
        <div className="glass-card space-y-4 rounded-2xl p-6 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Job Advertisement Details
            </h2>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('detailed')}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  mode === 'detailed' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Detailed Form
              </button>
              <button
                type="button"
                onClick={() => setMode('quick')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold transition ${
                  mode === 'quick' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <ClipboardPaste className="h-3 w-3" /> Quick Paste
              </button>
            </div>
          </div>

          {mode === 'quick' ? (
            <form onSubmit={handleQuickExtractAndScan} className="space-y-4">
              <div>
                <label htmlFor="inp-quick-paste" className="text-xs font-medium text-slate-600">
                  Paste Raw Job Post (LinkedIn / WhatsApp / Indeed / Email) *
                </label>
                <textarea
                  id="inp-quick-paste"
                  rows={10}
                  value={rawPaste}
                  onChange={(e) => setRawPaste(e.target.value)}
                  placeholder="Paste the entire job message or advertisement here. JobGuard AI will auto-extract title, contact email, salary, and remote hints..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                <ScanSearch className="h-4 w-4" />
                {loading ? 'Analyzing Job Posting...' : 'Analyze Job Posting'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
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
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inp-location" className="text-xs font-medium text-slate-600">
                    Job Location
                  </label>
                  <input
                    id="inp-location"
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bengaluru / Remote"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inp-emp-type" className="text-xs font-medium text-slate-600">
                    Employment Type
                  </label>
                  <select
                    id="inp-emp-type"
                    value={form.employment_type}
                    onChange={(e) => setForm({ ...form, employment_type: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                    <option value="Temporary">Temporary</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inp-exp" className="text-xs font-medium text-slate-600">
                    Required Experience
                  </label>
                  <input
                    id="inp-exp"
                    type="text"
                    value={form.required_experience}
                    onChange={(e) => setForm({ ...form, required_experience: e.target.value })}
                    placeholder="e.g. 2-4 years"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inp-salary" className="text-xs font-medium text-slate-600">
                    Salary Range
                  </label>
                  <input
                    id="inp-salary"
                    type="text"
                    value={form.salary_range}
                    onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                    placeholder="e.g. $70,000 - $90,000"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="inp-profile" className="text-xs font-medium text-slate-600">
                    Company Profile
                  </label>
                  <textarea
                    id="inp-profile"
                    rows={2}
                    value={form.company_profile}
                    onChange={(e) => setForm({ ...form, company_profile: e.target.value })}
                    placeholder="About the company..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inp-reqs" className="text-xs font-medium text-slate-600">
                    Job Requirements
                  </label>
                  <textarea
                    id="inp-reqs"
                    rows={2}
                    value={form.requirements}
                    onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                    placeholder="Skills, education, certifications..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inp-benefits" className="text-xs font-medium text-slate-600">
                    Benefits
                  </label>
                  <input
                    id="inp-benefits"
                    type="text"
                    value={form.benefits}
                    onChange={(e) => setForm({ ...form, benefits: e.target.value })}
                    placeholder="Health insurance, PTO, etc."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inp-contact" className="text-xs font-medium text-slate-600">
                    Contact Information
                  </label>
                  <input
                    id="inp-contact"
                    type="text"
                    value={form.contact_info}
                    onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
                    placeholder="Recruiter email / phone / portal"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inp-apply" className="text-xs font-medium text-slate-600">
                  Application Instructions
                </label>
                <input
                  id="inp-apply"
                  type="text"
                  value={form.application_instructions}
                  onChange={(e) => setForm({ ...form, application_instructions: e.target.value })}
                  placeholder="How candidates are asked to apply..."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.has_company_logo}
                    onChange={(e) => setForm({ ...form, has_company_logo: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Company Logo Available
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.has_questions}
                    onChange={(e) => setForm({ ...form, has_questions: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Screening Questions
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.telecommuting}
                    onChange={(e) => setForm({ ...form, telecommuting: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Telecommuting / Remote
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.has_salary_info}
                    onChange={(e) => setForm({ ...form, has_salary_info: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Salary Info Available
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                <ScanSearch className="h-4 w-4" />
                {loading ? 'Analyzing Job Posting...' : 'Analyze Job Posting'}
              </button>
            </form>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {error}
            </div>
          )}
        </div>

        {/* Result Panel */}
        <div className="glass-card rounded-2xl p-6 xl:col-span-6">
          {!result ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center text-slate-500">
              <Sparkles className="h-10 w-10 text-indigo-600/70" />
              <p className="mt-3 max-w-sm text-sm">
                Fill in the job posting details, switch to <strong>Quick Paste</strong>, or load a sample advertisement, then click{' '}
                <strong className="text-slate-900">Analyze Job Posting</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Overall ML Verdict
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {result.prediction}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Model: {result.model_used} · {result.created_at.slice(0, 19).replace('T', ' ')} UTC
                  </p>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyle}`}>
                  Rule Risk: {result.risk_category}
                </span>
              </div>

              {/* Radial Gauge + Dual-Score Breakdown */}
              <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <FraudGauge probability={result.fraud_probability} />
                </div>
                <div className="space-y-3 sm:col-span-7">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Genuine Confidence</span>
                      <span className="tabular-nums font-bold text-indigo-700">
                        {result.genuine_probability}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(100, result.genuine_probability)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Rule-Based Risk Score</span>
                      <span className="tabular-nums font-bold text-slate-900">
                        {result.risk_score} / 100
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          result.risk_score >= 55
                            ? 'bg-rose-500'
                            : result.risk_score >= 25
                              ? 'bg-amber-500'
                              : 'bg-indigo-600'
                        }`}
                        style={{ width: `${Math.min(100, result.risk_score)}%` }}
                      />
                    </div>
                  </div>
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
                            : 'border-indigo-200 bg-indigo-50 text-indigo-700'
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
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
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
