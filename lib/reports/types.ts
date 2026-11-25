// Row shapes the report queries return. Plain serializable objects, so
// Server Components can pass them to client tables and charts.

export type ChannelSalesRow = {
  id: string
  channel: string
  /** Sales before VAT. */
  sales: number
  /** Credit notes for discounts, before VAT. */
  discountNotes: number
  /** Credit notes for returns, before VAT. */
  returnNotes: number
  /** sales − discountNotes − returnNotes */
  net: number
}

export type ProductSalesRow = {
  code: string
  /** Manufacturer part number. */
  partNumber: string
  description: string
  category: string
  units: number
  totalCost: number
  /** Sales before VAT. */
  totalSales: number
  /** totalSales − totalCost */
  profit: number
  /** profit / totalSales (0 when there were no sales) */
  margin: number
  /** Average unit price with VAT. */
  averagePrice: number
}

export type CategorySalesRow = {
  category: string
  /** Products in the catalog with this category. */
  productCount: number
  units: number
  totalCost: number
  /** Sales before VAT. */
  totalSales: number
  /** totalSales − totalCost */
  profit: number
  /** profit / totalSales (0 when there were no sales) */
  margin: number
  /** totalSales / the sum over every category (0 when nothing sold) */
  share: number
}

/** How the category report groups days into columns. */
export type Granularity = "day" | "week" | "month" | "year"

export type CategoryPeriod = {
  /** First day of the period, as "YYYY-MM-DD"; unique per report. */
  key: string
  /** First and last day, both clipped to the requested range. */
  start: string
  end: string
  /** Days that count: inside the range and not after today. */
  days: number
  /** Days in the whole calendar period (7 for a week, 28–31 for a month…). */
  periodDays: number
  /** Sales before VAT per category; categories with no sales are omitted. */
  values: Record<string, number>
}

export type ReportResult<TRow> = {
  rows: TRow[]
  /** When the query ran, as an ISO instant. */
  generatedAt: string
}

export type CategoryReportResult = ReportResult<CategorySalesRow> & {
  granularity: Granularity
  /** Every period in the range, in order, including ones with no sales. */
  periods: CategoryPeriod[]
}
