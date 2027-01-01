import { useEffect, useState } from 'react'
import { Award, BrainCircuit, Play, ShieldCheck } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews'
import {
  fetchClassificationResults,
  getErrorMessage,
  trainClassificationModels,
} from '../services/api'
import type { MultiModelEvaluationResponse } from '../types'

export function ModelInsightsPage({ refreshToken }: { refreshToken: number }) {
  const [result, setResult] = useState<MultiModelEvaluationResponse | null>(null)
  const [testSize, setTestSize] = useState(0.2)
  const [maxFeatures, setMaxFeatures] = useState(8000)
  const [loading, setLoading] = useState(true)
  const [training, setTraining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setResult(await fetchClassificationResults())
    } catch (err) {
      setResult(null)
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [refreshToken])

  const handleTrain = async () => {
    setTraining(true)
    setError(null)
    try {
      setResult(await trainClassificationModels({ test_size: testSize, max_features: maxFeatures }))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setTraining(false)
    }
  }

  const chartData =
    result?.models.map((m) => ({
      name: m.model_name.replace('Multinomial ', ''),
      Accuracy: Number((m.accuracy * 100).toFixed(1)),
      Precision: Number((m.precision * 100).toFixed(1)),
      Recall: Number((m.recall * 100).toFixed(1)),
      'F1-Score': Number((m.f1_score * 100).toFixed(1)),
      'ROC-AUC': Number((m.roc_auc * 100).toFixed(1)),
    })) ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          ML Model Insights &amp; Comparison
        </h1>
        <p className="text-sm text-slate-500">
          TF-IDF + metadata pipeline comparing Logistic Regression, Multinomial Naive Bayes, Random Forest, and Linear SVM.
        </p>
      </div>

      <div className="glass-card rounded-2xl p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-slate-500">Test Split Ratio</label>
            <select
              value={testSize}
              onChange={(e) => setTestSize(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value={0.2}>20% Test / 80% Train</option>
              <option value={0.25}>25% Test / 75% Train</option>
              <option value={0.3}>30% Test / 70% Train</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">TF-IDF Max Features</label>
            <select
              value={maxFeatures}
              onChange={(e) => setMaxFeatures(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value={5000}>5,000 n-grams</option>
              <option value={8000}>8,000 n-grams</option>
              <option value={12000}>12,000 n-grams</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleTrain}
              disabled={training}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {training ? <BrainCircuit className="h-4 w-4 animate-pulse" /> : <Play className="h-4 w-4" />}
              {training ? 'Training 4 Models...' : 'Train & Compare Models'}
            </button>
          </div>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={handleTrain} />}

      {loading ? (
        <LoadingState message="Loading model evaluation metrics..." />
      ) : !result ? (
        <EmptyState
          title="Models Not Trained Yet"
          description="Click Train & Compare Models to run the NLP classification benchmark."
          actionLabel="Train Models"
          onAction={handleTrain}
        />
      ) : (
        <>
          <div className="glass-card flex flex-col gap-2 rounded-2xl border-indigo-200 bg-indigo-50/60 p-4 text-xs text-indigo-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <p className="font-semibold">Best-Performing Model: {result.best_model}</p>
                <p className="mt-0.5 text-indigo-800">{result.selection_rationale}</p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3 py-1 font-medium text-indigo-700">
              Train: {result.train_samples} · Test: {result.test_samples}
            </span>
          </div>

          <div className="glass-card flex items-center gap-2.5 rounded-2xl p-3.5 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
            <span>{result.leakage_note}</span>
          </div>

          {/* Model Comparison Table */}
          <div className="glass-card overflow-x-auto rounded-2xl p-5">
            <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
              Classification Metrics (Fraudulent Class)
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Algorithm</th>
                  <th className="py-2 pr-3 font-semibold">Accuracy</th>
                  <th className="py-2 pr-3 font-semibold">Precision</th>
                  <th className="py-2 pr-3 font-semibold">Recall</th>
                  <th className="py-2 pr-3 font-semibold">F1-Score</th>
                  <th className="py-2 pr-3 font-semibold">ROC-AUC</th>
                  <th className="py-2 font-semibold">Confusion Matrix (TN/FP | FN/TP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.models.map((m) => (
                  <tr key={m.model_key} className={m.is_best ? 'bg-indigo-50/50' : ''}>
                    <td className="py-3 pr-3 font-semibold text-slate-900">
                      {m.model_name}
                      {m.is_best && (
                        <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] text-white">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3">{(m.accuracy * 100).toFixed(2)}%</td>
                    <td className="py-3 pr-3">{(m.precision * 100).toFixed(2)}%</td>
                    <td className="py-3 pr-3">{(m.recall * 100).toFixed(2)}%</td>
                    <td className="py-3 pr-3 font-bold text-indigo-700">{(m.f1_score * 100).toFixed(2)}%</td>
                    <td className="py-3 pr-3">{(m.roc_auc * 100).toFixed(2)}%</td>
                    <td className="py-3 font-mono text-[11px] text-slate-600">
                      [{m.confusion_matrix[0]?.join(', ')}] / [{m.confusion_matrix[1]?.join(', ')}]
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Comparison Chart */}
          <div className="glass-card rounded-2xl p-5">
            <h2 className="font-display mb-3 text-base font-semibold text-slate-900">
              Model Performance Comparison (%)
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Accuracy" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Precision" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Recall" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="F1-Score" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ROC-AUC" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ROC Curve Comparison */}
          {result.models.some((m) => m.roc_curve && m.roc_curve.length > 0) && (
            <div className="glass-card rounded-2xl p-5">
              <h2 className="font-display mb-1 text-base font-semibold text-slate-900">
                Multi-Model ROC Curve Comparison
              </h2>
              <p className="mb-3 text-xs text-slate-500">
                True Positive Rate (Recall) vs False Positive Rate across classification thresholds.
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="fpr"
                      type="number"
                      domain={[0, 1]}
                      tick={{ fontSize: 11 }}
                      label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -2, fontSize: 11 }}
                    />
                    <YAxis
                      dataKey="tpr"
                      type="number"
                      domain={[0, 1]}
                      tick={{ fontSize: 11 }}
                      label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 11 }}
                    />
                    <Tooltip />
                    <Legend />
                    {result.models.map((m, idx) => {
                      const colors = ['#4f46e5', '#2563eb', '#d97706', '#e11d48']
                      return (
                        <Line
                          key={m.model_key}
                          data={m.roc_curve ?? []}
                          type="monotone"
                          dataKey="tpr"
                          name={`${m.model_name} (AUC ${(m.roc_auc * 100).toFixed(1)}%)`}
                          stroke={colors[idx % colors.length]}
                          strokeWidth={m.is_best ? 3 : 1.75}
                          dot={false}
                        />
                      )
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
