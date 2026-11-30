import "server-only"

import { connection } from "next/server"

import { addDaysISO, daysInRangeISO, todayISO } from "@/lib/dates"
import type { DateRange } from "@/lib/validation"

import { VAT_RATE } from "@/lib/pricing"
import { ABC_LIMITS, TARGET_GROWTH } from "@/lib/reports/config"
import type {
  CategoryPeriod,
  CategoryReportResult,
  CategorySalesRow,
  ChannelSalesRow,
  ChannelSeasonalityResult,
  ChannelSeasonalityRow,
  Granularity,
  MonthComparison,
  MonthlyComparisonResult,
  Period,
  ProductSalesRow,
  ReportResult,
  TrendPeriod,
  TrendReportResult,
} from "@/lib/reports/types"

import { catalog, type CatalogProduct } from "./products"
import channels from "./seed/channels.json"

// Report queries (dummy). In a real project each exported function's body
// becomes a SQL query (see data/products.ts for the shape): keep the
// signatures (a validated DateRange in, ReportResult out) and the pages,
// tables and charts keep working.
//
// Numbers are generated from the JSON catalogs, day by day, with a
// deterministic hash: the same range always returns the same figures, and a
// different range returns different ones. Days after today have no sales.
// Volume grows year over year and follows a seasonal calendar (see
// dayFactor), so trend and year-over-year charts have something to show.

/** Simulated database latency, so loading states are visible in development. */
const LATENCY_MS = 600

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// FNV-1a → [0, 1)
function hash(input: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0) / 0x100000000
}

/** Every date in the range up to today, as "YYYY-MM-DD". */
function daysIn({ inicio, fin }: DateRange) {
  const today = todayISO()
  const last = fin < today ? fin : today
  const days: string[] = []
  for (let day = inicio; day <= last; day = addDaysISO(day, 1)) {
    days.push(day)
  }
  return days
}

/** Yearly growth of the dummy business (compounding). */
const ANNUAL_GROWTH = 0.06
/** The date where the growth factor is 1: today's catalog volumes. */
const GROWTH_BASE = "2026-07-01"

/**
 * Monthly seasonality of an electronics retailer in Guatemala (average ≈ 1):
 * back to school in January, a dip around Semana Santa (April), Bono 14 in
 * July, Black Friday in November and the aguinaldo in December. Products
 * follow it; each channel has its own profile in channels.json (schools in
 * January, government at fiscal year-end, online on Black Friday…).
 */
const SEASONALITY = [
  1.1, 0.95, 0.92, 0.88, 0.92, 0.95, 1.15, 0.95, 0.92, 0.95, 1.12, 1.3,
]

/**
 * Daily volume factor: random noise around 1, lower on Sundays, times the
 * month's seasonality and the long-run growth.
 */
function dayFactor(day: string, id: string, seasonality = SEASONALITY) {
  const date = new Date(`${day}T12:00:00Z`)
  const sunday = date.getUTCDay() === 0
  const years = (daysInRangeISO(GROWTH_BASE, day) - 1) / 365.25
  return (
    (0.6 + hash(`${day}:${id}`) * 0.8) *
    (sunday ? 0.45 : 1) *
    seasonality[date.getUTCMonth()] *
    (1 + ANNUAL_GROWTH) ** years
  )
}

const round2 = (n: number) => Math.round(n * 100) / 100

export async function getSalesByChannel(
  range: DateRange
): Promise<ReportResult<ChannelSalesRow>> {
  await connection()
  await sleep(LATENCY_MS)
  const days = daysIn(range)

  const rows = channels.map((channel) => {
    let sales = 0
    let discountNotes = 0
    let returnNotes = 0
    for (const day of days) {
      const daySales =
        channel.dailySales * dayFactor(day, channel.id, channel.seasonality)
      sales += daySales
      discountNotes +=
        daySales * channel.discountRate * hash(`${day}:${channel.id}:d`) * 2
      // Returns are occasional: roughly one day in four.
      if (hash(`${day}:${channel.id}:r`) < 0.25) {
        returnNotes += daySales * channel.returnRate * 4
      }
    }
    sales = round2(sales)
    discountNotes = round2(discountNotes)
    returnNotes = round2(returnNotes)
    return {
      id: channel.id,
      channel: channel.name,
      sales,
      discountNotes,
      returnNotes,
      net: round2(sales - discountNotes - returnNotes),
    }
  })

  return { rows, generatedAt: new Date().toISOString() }
}

/** One product's units and sales (before VAT) on one day. */
function productDay(product: CatalogProduct, day: string) {
  // dailyUnits can be fractional (0.3 ≈ two units a week for a slow mover).
  // Round the expected units up or down at random (deterministically), so
  // the long-run average matches instead of always rounding to 0.
  const expected = product.dailyUnits * dayFactor(day, product.code)
  const units =
    Math.floor(expected) +
    (hash(`${day}:${product.code}:u`) < expected % 1 ? 1 : 0)
  // Price varies a little by day (promotions, customer price lists).
  const price =
    product.unitPrice * (0.94 + hash(`${day}:${product.code}:p`) * 0.08)
  return { units, sales: units * price }
}

/** Every product's units and sales over `days`, sales rounded per product. */
function productTotals(products: CatalogProduct[], days: string[]) {
  return products.map((product) => {
    let units = 0
    let sales = 0
    for (const day of days) {
      const sold = productDay(product, day)
      units += sold.units
      sales += sold.sales
    }
    return {
      product,
      units,
      totalSales: round2(sales),
      totalCost: round2(units * product.unitCost),
    }
  })
}

/** Sales and cost (before VAT) of the whole catalog on one day. */
function dayTotals(products: CatalogProduct[], day: string) {
  let sales = 0
  let cost = 0
  for (const product of products) {
    const sold = productDay(product, day)
    sales += sold.sales
    cost += sold.units * product.unitCost
  }
  return { sales, cost }
}

export async function getSalesByProduct(
  range: DateRange
): Promise<ReportResult<ProductSalesRow>> {
  await connection()
  await sleep(LATENCY_MS)
  const products = await catalog()
  const days = daysIn(range)

  const sorted = productTotals(products, days)
    .map(({ product, units, totalSales, totalCost }) => {
      const profit = round2(totalSales - totalCost)
      return {
        code: product.code,
        partNumber: product.partNumber,
        description: product.description,
        category: product.category,
        units,
        totalCost,
        totalSales,
        profit,
        margin: totalSales ? profit / totalSales : 0,
        averagePrice: units ? round2((totalSales * (1 + VAT_RATE)) / units) : 0,
      }
    })
    // Best sellers first, like the report's default order.
    .sort((a, b) => b.totalSales - a.totalSales)

  // ABC (Pareto) classes, best sellers first: A until 80 % of sales, B
  // until 95 %, C for the rest. The product that crosses a line belongs to
  // the class it starts in, so A is never empty when anything sold.
  const total = sorted.reduce((sum, row) => sum + row.totalSales, 0)
  let cumulative = 0
  const rows: ProductSalesRow[] = sorted.map((row) => {
    const before = total ? cumulative / total : 0
    cumulative += row.totalSales
    const share = total ? row.totalSales / total : 0
    return {
      ...row,
      share,
      cumulativeShare: total ? cumulative / total : 0,
      abc: !row.totalSales
        ? "C"
        : before < ABC_LIMITS.A
          ? "A"
          : before < ABC_LIMITS.B
            ? "B"
            : "C",
    }
  })

  return { rows, generatedAt: new Date().toISOString() }
}

/**
 * Column (or point) size for the time reports, from the range length: about
 * 31 at most, so columns stay readable on a phone.
 */
function granularityFor({ inicio, fin }: DateRange): Granularity {
  const days = daysInRangeISO(inicio, fin)
  if (days <= 31) return "day"
  if (days <= 182) return "week"
  if (days <= 1096) return "month"
  return "year"
}

/**
 * The whole calendar period containing `day`, ignoring the range. Weeks run
 * Monday to Sunday (ISO 8601), like SQL's `date_trunc('week', …)`, so a real
 * query returns the same columns. A business closed on Sundays then has its
 * quiet day at the end of the week, not starting a new column.
 */
function periodBounds(day: string, granularity: Granularity) {
  switch (granularity) {
    case "day":
      return { start: day, end: day }
    case "week": {
      // getUTCDay: 0 = Sunday … 6 = Saturday → days since Monday.
      const sinceMonday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7
      const start = addDaysISO(day, -sinceMonday)
      return { start, end: addDaysISO(start, 6) }
    }
    case "month": {
      const start = `${day.slice(0, 7)}-01`
      const [year, month] = day.split("-").map(Number)
      const next =
        month === 12
          ? `${year + 1}-01-01`
          : `${year}-${String(month + 1).padStart(2, "0")}-01`
      return { start, end: addDaysISO(next, -1) }
    }
    case "year":
      return {
        start: `${day.slice(0, 4)}-01-01`,
        end: `${day.slice(0, 4)}-12-31`,
      }
  }
}

/**
 * Every period in the range, in order and clipped to it, including future
 * ones (no sales), so the axis always covers the whole range. `counted` are
 * the period's days that count: in the range and not after today.
 *
 * A period is partial when fewer of its days count than the calendar period
 * has: the range cuts it, or part of it hasn't happened yet. Days with no
 * sales (a closed Sunday, a holiday) still count: the period is complete,
 * just slow.
 */
function buildPeriods(range: DateRange, granularity: Granularity) {
  const today = todayISO()
  const periods: (Period & { all: string[]; counted: string[] })[] = []
  const periodOf = new Map<string, (typeof periods)[number]>()
  for (let day = range.inicio; day <= range.fin; day = addDaysISO(day, 1)) {
    const bounds = periodBounds(day, granularity)
    let period = periodOf.get(bounds.start)
    if (!period) {
      period = {
        key: day,
        start: day,
        end: day,
        days: 0,
        periodDays: daysInRangeISO(bounds.start, bounds.end),
        all: [],
        counted: [],
      }
      periods.push(period)
      periodOf.set(bounds.start, period)
    }
    period.end = day
    period.all.push(day)
    if (day <= today) {
      period.days += 1
      period.counted.push(day)
    }
  }
  return periods
}

export async function getSalesByCategory(
  range: DateRange
): Promise<CategoryReportResult> {
  await connection()
  await sleep(LATENCY_MS)
  const products = await catalog()
  const granularity = granularityFor(range)

  const periods: CategoryPeriod[] = buildPeriods(range, granularity).map(
    ({ counted, ...period }) => {
      const values: Record<string, number> = {}
      for (const day of counted) {
        for (const product of products) {
          const { sales } = productDay(product, day)
          values[product.categoryCode] =
            (values[product.categoryCode] ?? 0) + sales
        }
      }
      for (const category in values) values[category] = round2(values[category])
      return { ...period, values }
    }
  )

  const categoryNames: Record<string, string> = {}
  for (const product of products) {
    categoryNames[product.categoryCode] = product.categoryName
  }

  const totals = new Map<
    string,
    { productCount: number; units: number; totalCost: number; sales: number }
  >()
  for (const { product, units, totalSales, totalCost } of productTotals(
    products,
    daysIn(range)
  )) {
    const total = totals.get(product.categoryCode) ?? {
      productCount: 0,
      units: 0,
      totalCost: 0,
      sales: 0,
    }
    total.productCount += 1
    total.units += units
    total.totalCost += totalCost
    total.sales += totalSales
    totals.set(product.categoryCode, total)
  }

  const grandTotal = [...totals.values()].reduce((sum, t) => sum + t.sales, 0)
  const rows: CategorySalesRow[] = [...totals]
    .map(([code, t]) => {
      const totalSales = round2(t.sales)
      const totalCost = round2(t.totalCost)
      const profit = round2(totalSales - totalCost)
      return {
        code,
        category: categoryNames[code] ?? code,
        productCount: t.productCount,
        units: t.units,
        totalCost,
        totalSales,
        profit,
        margin: totalSales ? profit / totalSales : 0,
        share: grandTotal ? totalSales / grandTotal : 0,
      }
    })
    .sort((a, b) => b.totalSales - a.totalSales)

  return {
    rows,
    granularity,
    periods,
    categoryNames,
    generatedAt: new Date().toISOString(),
  }
}

/** Days between a day and the same weekday a year earlier (52 weeks). */
const PRIOR_YEAR_DAYS = 364

export async function getSalesTrend(
  range: DateRange
): Promise<TrendReportResult> {
  await connection()
  await sleep(LATENCY_MS)
  const products = await catalog()
  const granularity = granularityFor(range)
  const frames = buildPeriods(range, granularity)

  // Per period: actual sales and cost on counted days, and the prior year
  // for the same weekdays (whole period, and counted days only).
  const raw = frames.map(({ all, counted, ...period }) => {
    let sales = 0
    let cost = 0
    for (const day of counted) {
      const totals = dayTotals(products, day)
      sales += totals.sales
      cost += totals.cost
    }
    // Counted days are the period's first ones (up to today).
    const lastCounted = counted.at(-1)
    let priorSales = 0
    let priorSalesToDate = 0
    for (const day of all) {
      const prior = dayTotals(products, addDaysISO(day, -PRIOR_YEAR_DAYS)).sales
      priorSales += prior
      if (lastCounted && day <= lastCounted) priorSalesToDate += prior
    }
    return {
      period,
      hasData: counted.length > 0,
      sales,
      cost,
      priorSales,
      priorSalesToDate,
    }
  })

  // Goal and pace. The goal follows last year's curve (seasonality
  // included), so "ahead of goal" means ahead for this time of year.
  const goalFactor = 1 + TARGET_GROWTH
  const salesToDate = raw.reduce((sum, p) => sum + p.sales, 0)
  const goalToDate =
    raw.reduce((sum, p) => sum + p.priorSalesToDate, 0) * goalFactor
  const pace = goalToDate ? salesToDate / goalToDate : 0
  const lastWithData = raw.findLastIndex((p) => p.hasData)
  const ongoing = range.fin > todayISO() && lastWithData >= 0

  let cumulativeSales = 0
  let cumulativeGoal = 0
  const rows: TrendPeriod[] = raw.map((p, i) => {
    cumulativeSales += p.sales
    const cumulativeGoalToDate =
      cumulativeGoal + p.priorSalesToDate * goalFactor
    cumulativeGoal += p.priorSales * goalFactor
    // Projection: from the last actual point, add the rest of the goal at
    // the current pace vs. the goal.
    const projection = !ongoing
      ? null
      : i === lastWithData
        ? cumulativeSales
        : i > lastWithData
          ? salesToDate + (cumulativeGoal - goalToDate) * pace
          : null
    return {
      ...p.period,
      sales: p.hasData ? round2(p.sales) : null,
      cost: p.hasData ? round2(p.cost) : null,
      profit: p.hasData ? round2(p.sales - p.cost) : null,
      margin: p.hasData && p.sales ? (p.sales - p.cost) / p.sales : null,
      priorSales: round2(p.priorSales),
      priorSalesToDate: round2(p.priorSalesToDate),
      cumulativeSales: p.hasData ? round2(cumulativeSales) : null,
      cumulativeGoal: round2(cumulativeGoal),
      cumulativeGoalToDate: round2(cumulativeGoalToDate),
      projection: projection === null ? null : round2(projection),
    }
  })

  // Headline totals rounded per product, like the other reports, so this
  // report's sales match theirs for the same range.
  const byProduct = productTotals(products, daysIn(range))
  const sales = round2(byProduct.reduce((sum, p) => sum + p.totalSales, 0))
  const cost = round2(byProduct.reduce((sum, p) => sum + p.totalCost, 0))

  return {
    rows,
    granularity,
    summary: {
      sales,
      cost,
      profit: round2(sales - cost),
      priorSalesToDate: round2(
        raw.reduce((sum, p) => sum + p.priorSalesToDate, 0)
      ),
      goalToDate: round2(goalToDate),
      goal: round2(cumulativeGoal),
      projectedSales: ongoing ? rows.at(-1)!.projection : null,
    },
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Each month of `year` against the same calendar month a year earlier.
 * Last year's months are always complete. This year's month in progress
 * counts up to today, and also gets last year's sales for the same days of
 * the month (priorSalesToDate), so its change is like-for-like.
 */
export async function getMonthlyComparison(
  year: number
): Promise<MonthlyComparisonResult> {
  await connection()
  await sleep(LATENCY_MS)
  const products = await catalog()
  const today = todayISO()
  const pad = (n: number) => String(n).padStart(2, "0")

  const rows: MonthComparison[] = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1
    const start = `${year}-${pad(month)}-01`
    const { end } = periodBounds(start, "month")
    const priorStart = `${year - 1}-${pad(month)}-01`
    const { end: priorEnd } = periodBounds(priorStart, "month")

    let sales = 0
    let days = 0
    for (
      let day = start;
      day <= end && day <= today;
      day = addDaysISO(day, 1)
    ) {
      sales += dayTotals(products, day).sales
      days += 1
    }
    let priorSales = 0
    let priorSalesToDate = 0
    for (let day = priorStart; day <= priorEnd; day = addDaysISO(day, 1)) {
      const prior = dayTotals(products, day).sales
      priorSales += prior
      // Same day of the month as one that counts this year.
      if (Number(day.slice(8)) <= days) priorSalesToDate += prior
    }

    return {
      key: start,
      start,
      end,
      days,
      periodDays: daysInRangeISO(start, end),
      month,
      sales: days ? round2(sales) : null,
      priorSales: round2(priorSales),
      priorSalesToDate: round2(priorSalesToDate),
    }
  })

  return {
    rows,
    year,
    priorYear: year - 1,
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Sales (before VAT) of each channel in each month of `year`, with an index
 * of how strong the month is for that channel: its average daily sales in
 * the month over its average daily sales in the year (1 = a normal month).
 * Daily averages keep February and a month in progress comparable.
 */
export async function getChannelSeasonality(
  year: number
): Promise<ChannelSeasonalityResult> {
  await connection()
  await sleep(LATENCY_MS)
  const today = todayISO()
  const pad = (n: number) => String(n).padStart(2, "0")

  const months = Array.from({ length: 12 }, (_, i) => {
    const start = `${year}-${pad(i + 1)}-01`
    const { end } = periodBounds(start, "month")
    let days = 0
    for (
      let day = start;
      day <= end && day <= today;
      day = addDaysISO(day, 1)
    ) {
      days += 1
    }
    return {
      key: start,
      start,
      end,
      days,
      periodDays: daysInRangeISO(start, end),
    }
  })

  // Steady order (long-run volume), not this year's ranking, so a channel
  // keeps its row whatever the year.
  const rows: ChannelSeasonalityRow[] = [...channels]
    .sort((a, b) => b.dailySales - a.dailySales)
    .map((channel) => {
      const sales = months.map((month) => {
        if (!month.days) return null
        let total = 0
        for (let i = 0, day = month.start; i < month.days; i++) {
          total +=
            channel.dailySales * dayFactor(day, channel.id, channel.seasonality)
          day = addDaysISO(day, 1)
        }
        return round2(total)
      })
      const countedDays = months.reduce((sum, m) => sum + m.days, 0)
      const total = round2(sales.reduce<number>((sum, v) => sum + (v ?? 0), 0))
      const yearlyDaily = countedDays ? total / countedDays : 0
      const index = sales.map((value, i) =>
        value === null || !yearlyDaily
          ? null
          : value / months[i].days / yearlyDaily
      )
      return { id: channel.id, channel: channel.name, sales, index, total }
    })

  return { rows, months, year, generatedAt: new Date().toISOString() }
}
