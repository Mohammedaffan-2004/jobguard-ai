export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export const CLUSTER_COLORS = [
  '#4f46e5', // indigo
  '#0d9488', // teal
  '#d97706', // amber
  '#e11d48', // rose
  '#7c3aed', // violet
  '#0284c7', // sky
]
