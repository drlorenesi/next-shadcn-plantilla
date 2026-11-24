import "server-only"

import { addDaysISO, todayISO } from "@/lib/dates"
import type { DateRange } from "@/lib/validation"

import channels from "./data/channels.json"
import products from "./data/products.json"
import type { ChannelSalesRow, ProductSalesRow, ReportResult } from "./types"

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
        const dayUnits = Math.round(
          product.dailyUnits * dayFactor(day, product.code)
        )
        // Price varies a little by day (promotions, customer price lists).
        const price =
          product.unitPrice * (0.94 + hash(`${day}:${product.code}:p`) * 0.08)
        units += dayUnits
        totalSales += dayUnits * price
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
