// Product analysis shared by the charts, the table and the (server) results:
// a plain module, so Server and Client Components can both import it.

import { TARGET_MARGIN } from "@/lib/reports/config"
import type { ProductSalesRow } from "@/lib/reports/types"

type Abc = ProductSalesRow["abc"]

/**
 * ABC classes on the ordinal blue ramp: A (the few products that make most
 * of the sales) is the strongest step. The ramp flips in dark mode, where
 * lighter is stronger (see app/globals.css).
 */
export const ABC_COLORS: Record<Abc, string> = {
  A: "var(--chart-seq-8)",
  B: "var(--chart-seq-5)",
  C: "var(--chart-seq-2)",
}

export const ABC_LABELS: Record<Abc, string> = {
  A: "Clase A",
  B: "Clase B",
  C: "Clase C",
}

/** Median of the products' sales: the line between "high" and "low" sales. */
export function medianSales(rows: ProductSalesRow[]) {
  const sales = rows
    .map((row) => row.totalSales)
    .filter((value) => value > 0)
    .sort((a, b) => a - b)
  if (!sales.length) return 0
  const mid = Math.floor(sales.length / 2)
  return sales.length % 2 ? sales[mid] : (sales[mid - 1] + sales[mid]) / 2
}

/** High sales (at or above the median) and margin below the target. */
export function isFlagged(row: ProductSalesRow, median: number) {
  return (
    row.totalSales > 0 && row.totalSales >= median && row.margin < TARGET_MARGIN
  )
}
