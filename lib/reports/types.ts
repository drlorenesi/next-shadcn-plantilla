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
  /** totalSales / the sum over every product */
  share: number
  /** Share of this product plus every better seller (Pareto curve). */
  cumulativeShare: number
  /** ABC class from cumulativeShare (see ABC_LIMITS). */
  abc: "A" | "B" | "C"
}

export type CategorySalesRow = {
  /** The category's code: its identity (colors key on it, not the name). */
  code: string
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

/** How time reports group days into columns or points. */
export type Granularity = "day" | "week" | "month" | "year"

/** One column or point of a time report. */
export type Period = {
  /** First day of the period, as "YYYY-MM-DD"; unique per report. */
  key: string
  /** First and last day, both clipped to the requested range. */
  start: string
  end: string
  /** Days that count: inside the range and not after today. */
  days: number
  /** Days in the whole calendar period (7 for a week, 28–31 for a month…). */
  periodDays: number
}

export type CategoryPeriod = Period & {
  /** Sales before VAT per category code; categories with no sales are omitted. */
  values: Record<string, number>
}

/**
 * One period of the trend report. Amounts are before VAT. Values that don't
 * exist yet (the period is entirely after today) are null, so lines stop.
 */
export type TrendPeriod = Period & {
  sales: number | null
  cost: number | null
  profit: number | null
  margin: number | null
  /** The same days 52 weeks earlier (same weekdays), for the whole period. */
  priorSales: number
  /** Like priorSales, but only for the days that count (like-for-like). */
  priorSalesToDate: number
  /** Running total of sales up to the end of this period. */
  cumulativeSales: number | null
  /** Running goal: the prior year's running total × (1 + TARGET_GROWTH). */
  cumulativeGoal: number
  /**
   * Running goal up to the last counted day: equals cumulativeGoal for a
   * complete period; less for one that isn't over (compare it with
   * cumulativeSales).
   */
  cumulativeGoalToDate: number
  /** Running total if the current pace vs. the goal holds; null before today. */
  projection: number | null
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
  /** Category code → current name, for the chart's legend. */
  categoryNames: Record<string, string>
}

export type TrendReportResult = ReportResult<TrendPeriod> & {
  granularity: Granularity
  summary: {
    sales: number
    cost: number
    profit: number
    /** Prior-year sales for the same counted days. */
    priorSalesToDate: number
    /** Goal for the counted days, and for the whole range. */
    goalToDate: number
    goal: number
    /** Projected sales for the whole range; null when it has already ended. */
    projectedSales: number | null
  }
}

/** One month of the year-over-year comparison. Amounts are before VAT. */
export type MonthComparison = Period & {
  /** 1–12 */
  month: number
  /** This year's sales on the days that count; null if the month hasn't started. */
  sales: number | null
  /** The whole month last year. */
  priorSales: number
  /** Last year, same days of the month as the ones that count (like-for-like). */
  priorSalesToDate: number
}

export type MonthlyComparisonResult = ReportResult<MonthComparison> & {
  year: number
  priorYear: number
}

export type ChannelSeasonalityRow = {
  id: string
  channel: string
  /** Sales before VAT per month (Jan…Dec); null before the month starts. */
  sales: (number | null)[]
  /**
   * Month strength for this channel: its average daily sales in the month
   * over its average daily sales in the year (1 = a normal month).
   */
  index: (number | null)[]
  /** Sales before VAT for the year (to date). */
  total: number
}

export type ChannelSeasonalityResult = ReportResult<ChannelSeasonalityRow> & {
  year: number
  /** The 12 months, with how many of their days count (see Period). */
  months: Period[]
}
