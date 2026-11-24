// Calendar dates travel as ISO strings ("YYYY-MM-DD") everywhere: form state,
// the URL and the data layer. They only become Date objects inside the
// calendar, and are shown to people as DD/MM/YYYY. Plain strings can't shift
// a day when the server and the browser are in different time zones.

/**
 * The business's time zone. "Today" is computed here, not in the server's
 * zone: a host running in UTC would otherwise roll over to tomorrow in the
 * afternoon. Each project sets its own.
 */
export const APP_TIME_ZONE = "America/Guatemala"

/** Earliest date the reports accept. */
export const MIN_DATE = "2000-01-01"

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
// Typed dates: DD/MM/YYYY, also with "-" or "." and one-digit day/month, or
// eight digits with no separator (DDMMYYYY). The no-separator form matters on
// phones: the numeric keypad iOS shows for inputMode="numeric" has no "/".
const DISPLAY_DATE =
  /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$|^(\d{2})(\d{2})(\d{4})$/

function pad(n: number) {
  return String(n).padStart(2, "0")
}

function isRealDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function toISO(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`
}

/** True for an existing calendar date in "YYYY-MM-DD" form (rejects 2026-02-31). */
export function isISODate(value: string) {
  const match = ISO_DATE.exec(value)
  if (!match) return false
  return isRealDate(Number(match[1]), Number(match[2]), Number(match[3]))
}

/** Today in APP_TIME_ZONE, as "YYYY-MM-DD". */
export function todayISO(now: Date = new Date()) {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function startOfMonthISO(iso: string) {
  return `${iso.slice(0, 7)}-01`
}

export function endOfYearISO(iso: string) {
  return `${iso.slice(0, 4)}-12-31`
}

/** Adds (or subtracts) whole days. */
export function addDaysISO(iso: string, days: number) {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return formatISODate(date)
}

/** Days from `start` to `end`, both included (same day = 1). */
export function daysInRangeISO(start: string, end: string) {
  const utc = (iso: string) => {
    const [year, month, day] = iso.split("-").map(Number)
    return Date.UTC(year, month - 1, day)
  }
  // UTC midnights: no DST hour can shift the division.
  return Math.round((utc(end) - utc(start)) / 86_400_000) + 1
}

/** First and last day of the month before the one containing `iso`. */
export function previousMonthISO(iso: string) {
  const [year, month] = iso.split("-").map(Number)
  const start = month === 1 ? toISO(year - 1, 12, 1) : toISO(year, month - 1, 1)
  return { start, end: addDaysISO(startOfMonthISO(iso), -1) }
}

/** "YYYY-MM-DD" → local Date at midnight (what react-day-picker expects). */
export function parseISODate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, month - 1, day)
}

/** Local Date → "YYYY-MM-DD". */
export function formatISODate(date: Date) {
  return toISO(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

/** "YYYY-MM-DD" → "DD/MM/YYYY". */
export function formatDisplayDate(iso: string) {
  const [year, month, day] = iso.split("-")
  return `${day}/${month}/${year}`
}

/**
 * Typed date (see DISPLAY_DATE) → "YYYY-MM-DD", or null when the text isn't
 * an existing date (e.g. 31/02/2026).
 */
export function parseDisplayDate(text: string) {
  const match = DISPLAY_DATE.exec(text.trim())
  if (!match) return null
  const parts = match[1] ? match.slice(1, 4) : match.slice(4, 7)
  const [day, month, year] = parts.map(Number)
  return isRealDate(year, month, day) ? toISO(year, month, day) : null
}

/** An instant (e.g. when a report was generated), in APP_TIME_ZONE. */
export function formatDateTime(isoInstant: string) {
  return new Intl.DateTimeFormat("es", {
    timeZone: APP_TIME_ZONE,
    dateStyle: "full",
    timeStyle: "short",
    // 24-hour clock whatever the locale's default (shown with "hrs").
    hourCycle: "h23",
  }).format(new Date(isoInstant))
}
