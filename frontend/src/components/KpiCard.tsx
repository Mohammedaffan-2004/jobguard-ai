import React from 'react'

interface KpiCardProps {
  title: string
  value: string
  subtitle?: string
  icon: React.ReactNode
  accent?: 'emerald' | 'amber' | 'sky' | 'rose'
}

const ACCENT_MAP = {
  emerald: 'bg-teal-50 border-teal-200 text-teal-700',
  amber: 'bg-amber-50 border-amber-200 text-amber-700',
  sky: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  rose: 'bg-rose-50 border-rose-200 text-rose-700',
}

export function KpiCard({ title, value, subtitle, icon, accent = 'emerald' }: KpiCardProps) {
  return (
    <div className="glass-card rounded-2xl p-5 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="font-display mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs leading-snug text-slate-500">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${ACCENT_MAP[accent]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}
