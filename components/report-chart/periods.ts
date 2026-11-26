// Labels for the periods of time reports (see `Period` in
// lib/reports/types.ts), shared by every time chart so they read the same.

import { formatDisplayDate } from "@/lib/dates"
import { APP_LOCALE } from "@/lib/format"
import type { Granularity, Period } from "@/lib/reports/types"

const monthShort = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
const monthLong = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})
const utc = (iso: string) => new Date(`${iso}T12:00:00Z`)

/** Axis label: short, from the period's first day ("22/11", "nov 2026"). */
export function periodAxisLabel(period: Period, granularity: Granularity) {
  switch (granularity) {
    case "day":
    case "week":
      return formatDisplayDate(period.start).slice(0, 5)
    case "month":
      return monthShort.format(utc(period.start)).replace(".", "")
    case "year":
      return period.start.slice(0, 4)
  }
}

/** Tooltip heading, plus the exact days when the period spans several. */
export function periodTitle(period: Period, granularity: Granularity) {
  const span =
    period.start === period.end
      ? undefined
      : `Del ${formatDisplayDate(period.start)} al ${formatDisplayDate(period.end)}`
  switch (granularity) {
    case "day":
      return { title: formatDisplayDate(period.start) }
    case "week":
      return { title: "Semana", span }
    case "month":
      return { title: monthLong.format(utc(period.start)), span }
    case "year":
      return { title: period.start.slice(0, 4), span }
  }
}

/**
 * "3 de 7 días" when the period is partial: the range cuts it, or part of it
 * hasn't happened yet. A period with no counted days (all in the future) is
 * just empty, not partial.
 */
export function periodPartial(period: Period) {
  return period.days > 0 && period.days < period.periodDays
    ? `${period.days} de ${period.periodDays} días`
    : undefined
}

/** A table/CSV label for the period: its title, plus the span when useful. */
export function periodName(period: Period, granularity: Granularity) {
  if (granularity === "week") {
    return `Semana del ${formatDisplayDate(period.start)}`
  }
  const { title } = periodTitle(period, granularity)
  return title.charAt(0).toUpperCase() + title.slice(1)
}

/** Nouns for card descriptions: "Venta sin IVA por semana". */
export const PER_PERIOD: Record<Granularity, string> = {
  day: "por día",
  week: "por semana",
  month: "por mes",
  year: "por año",
}

/**
 * X-axis tick step: every Nth period, so labels are evenly spaced and never
 * collide (Recharts' automatic skipping leaves uneven gaps). About 12 labels
 * on wide screens, 4 on phones ("sept 2026" is wide).
 */
export function periodTickInterval(count: number, wide: boolean) {
  return Math.max(0, Math.ceil(count / (wide ? 12 : 4)) - 1)
}
