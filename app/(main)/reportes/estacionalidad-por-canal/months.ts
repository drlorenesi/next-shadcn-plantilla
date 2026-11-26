// Plain module (no "use client"): the server results and the client table
// both use these helpers.

import { APP_LOCALE } from "@/lib/format"
import type { ChannelSeasonalityRow } from "@/lib/reports/types"

const utc = (month: number) => new Date(Date.UTC(2026, month, 15))
const long = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "long",
  timeZone: "UTC",
})
const short = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "short",
  timeZone: "UTC",
})

/** "Enero" … "Diciembre" */
export const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const name = long.format(utc(i))
  return name.charAt(0).toUpperCase() + name.slice(1)
})

/** "ene" … "dic" */
export const MONTHS_SHORT = Array.from({ length: 12 }, (_, i) =>
  short.format(utc(i)).replace(".", "")
)

/** "+38%" / "−22%": an index (1 = a normal month) as the difference. */
export function formatIndex(index: number) {
  const diff = Math.round((index - 1) * 100)
  if (diff === 0) return "en su promedio"
  return `${diff > 0 ? "+" : "−"}${Math.abs(diff)}%`
}

/** The month with the highest index, or null before any sales. */
export function peakMonth(row: ChannelSeasonalityRow) {
  let best: number | null = null
  row.index.forEach((value, i) => {
    if (value !== null && (best === null || value > (row.index[best] ?? 0))) {
      best = i
    }
  })
  return best
}
