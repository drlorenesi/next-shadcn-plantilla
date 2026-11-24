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

export type ReportResult<TRow> = {
  rows: TRow[]
  /** When the query ran, as an ISO instant. */
  generatedAt: string
}
