import "server-only"

import { addDaysISO, daysInRangeISO, todayISO } from "@/lib/dates"
import type { DateRange } from "@/lib/validation"

import channels from "./data/channels.json"
import products from "./data/products.json"
import type {
  CategoryPeriod,
  CategoryReportResult,
  CategorySalesRow,
  ChannelSalesRow,
  Granularity,
  ProductSalesRow,
  ReportResult,
} from "./types"

// Dummy data source. This file is the one seam a project replaces with real
// database queries: keep the function signatures (a validated DateRange in,
// ReportResult out) and the pages, tables and charts keep working.
//
// Numbers are generated from the JSON catalogs, day by day, with a
// deterministic hash: the same range always returns the same figures, and a
// different range returns different ones. Days after today have no sales.

/** Guatemala's VAT (IVA), used for the average price with VAT. */
const VAT_RATE = 0.12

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

/** Daily volume factor: around 1, lower on Sundays. */
function dayFactor(day: string, id: string) {
  const sunday = new Date(`${day}T12:00:00Z`).getUTCDay() === 0
  return (0.6 + hash(`${day}:${id}`) * 0.8) * (sunday ? 0.45 : 1)
}

const round2 = (n: number) => Math.round(n * 100) / 100

export async function getSalesByChannel(
  range: DateRange
): Promise<ReportResult<ChannelSalesRow>> {
  await sleep(LATENCY_MS)
  const days = daysIn(range)

  const rows = channels.map((channel) => {
    let sales = 0
    let discountNotes = 0
    let returnNotes = 0
    for (const day of days) {
      const daySales = channel.dailySales * dayFactor(day, channel.id)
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

type Product = (typeof products)[number]

/** One product's units and sales (before VAT) on one day. */
function productDay(product: Product, day: string) {
  const units = Math.round(product.dailyUnits * dayFactor(day, product.code))
  // Price varies a little by day (promotions, customer price lists).
  const price =
    product.unitPrice * (0.94 + hash(`${day}:${product.code}:p`) * 0.08)
  return { units, sales: units * price }
}

export async function getSalesByProduct(
  range: DateRange
): Promise<ReportResult<ProductSalesRow>> {
  await sleep(LATENCY_MS)
  const days = daysIn(range)

  const rows = products
    .map((product) => {
      let units = 0
      let totalSales = 0
      for (const day of days) {
        const sold = productDay(product, day)
        units += sold.units
        totalSales += sold.sales
      }
      totalSales = round2(totalSales)
      const totalCost = round2(units * product.unitCost)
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

  return { rows, generatedAt: new Date().toISOString() }
}

/**
 * Column size for the category chart, from the range length: about 31
 * columns at most, so bars stay readable on a phone.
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

export async function getSalesByCategory(
  range: DateRange
): Promise<CategoryReportResult> {
  await sleep(LATENCY_MS)
  const granularity = granularityFor(range)
  const today = todayISO()

  // Every period in the range, clipped to it, including future ones (no
  // sales), so the axis always covers the whole range. A period is partial
  // when fewer of its days count than the calendar period has: the range cuts
  // it, or part of it hasn't happened yet. Days with no sales (a closed
  // Sunday, a holiday) still count: the period is complete, just slow.
  const periods: CategoryPeriod[] = []
  const periodOf = new Map<string, CategoryPeriod>()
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
        values: {},
      }
      periods.push(period)
      periodOf.set(bounds.start, period)
    }
    period.end = day
    if (day > today) continue
    period.days += 1
    for (const product of products) {
      const { sales } = productDay(product, day)
      period.values[product.category] =
        (period.values[product.category] ?? 0) + sales
    }
  }
  for (const period of periods) {
    for (const category in period.values) {
      period.values[category] = round2(period.values[category])
    }
  }

  const totals = new Map<
    string,
    { productCount: number; units: number; totalCost: number; sales: number }
  >()
  const days = daysIn(range)
  for (const product of products) {
    const total = totals.get(product.category) ?? {
      productCount: 0,
      units: 0,
      totalCost: 0,
      sales: 0,
    }
    total.productCount += 1
    let units = 0
    let sales = 0
    for (const day of days) {
      const sold = productDay(product, day)
      units += sold.units
      sales += sold.sales
    }
    // Rounded per product, like the product report, so both totals match.
    total.units += units
    total.totalCost += round2(units * product.unitCost)
    total.sales += round2(sales)
    totals.set(product.category, total)
  }

  const grandTotal = [...totals.values()].reduce((sum, t) => sum + t.sales, 0)
  const rows: CategorySalesRow[] = [...totals]
    .map(([category, t]) => {
      const totalSales = round2(t.sales)
      const totalCost = round2(t.totalCost)
      const profit = round2(totalSales - totalCost)
      return {
        category,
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
    generatedAt: new Date().toISOString(),
  }
}
