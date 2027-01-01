import React from 'react'

interface KpiCardProps {
  title: string
  value: string
  subtitle?: string
  icon: React.ReactNode
  accent?: 'emerald' | 'amber' | 'sky' | 'rose'
}

const ACCENT_MAP = {
  emerald: 'from-indigo-500/15 to-blue-500/5 border-indigo-200 text-indigo-600',
  amber: 'from-amber-500/15 to-orange-500/5 border-amber-200 text-amber-600',
  sky: 'from-blue-500/15 to-sky-500/5 border-blue-200 text-blue-600',
  rose: 'from-rose-500/15 to-pink-500/5 border-rose-200 text-rose-600',
}

const BAR_MAP = {
  emerald: 'bg-indigo-600',
  amber: 'bg-amber-500',
  sky: 'bg-blue-600',
  rose: 'bg-rose-500',
}

export function KpiCard({ title, value, subtitle, icon, accent = 'sky' }: KpiCardProps) {
  return (
    <div className="glass-card relative overflow-hidden rounded-2xl p-5">
      <div className={`absolute inset-x-0 top-0 h-1 ${BAR_MAP[accent]}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="font-display tabular-nums mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs leading-snug text-slate-500">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${ACCENT_MAP[accent]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}
