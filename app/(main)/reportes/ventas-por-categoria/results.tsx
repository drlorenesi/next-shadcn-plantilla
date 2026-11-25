import { ReportSummary } from "@/components/report-summary"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatMoney, formatPercent } from "@/lib/format"
import { getSalesByCategory } from "@/lib/reports/queries"
import type { Granularity } from "@/lib/reports/types"
import type { DateRange } from "@/lib/validation"

import { CategoryChart } from "./category-chart"
import { CategoryTable } from "./category-table"

const PER: Record<Granularity, string> = {
  day: "por día",
  week: "por semana",
  month: "por mes",
  year: "por año",
}

export async function CategoryResults({ range }: { range: DateRange }) {
  const { rows, periods, granularity, generatedAt } =
    await getSalesByCategory(range)

  const sales = rows.reduce((total, row) => total + row.totalSales, 0)
  const profit = rows.reduce((total, row) => total + row.profit, 0)
  // Rows come sorted by sales, best first.
  const top = rows[0]?.totalSales ? rows[0] : undefined

  return (
    <>
      <ReportSummary
        range={range}
        generatedAt={generatedAt}
        stats={[
          { label: "Venta total sin IVA", value: formatMoney(sales) },
          { label: "Utilidad", value: formatMoney(profit) },
          {
            label: "Margen",
            value: sales ? formatPercent(profit / sales) : "—",
          },
          {
            label: "Categoría principal",
            value: top?.category ?? "—",
            hint: top ? `${formatPercent(top.share)} de la venta` : undefined,
          },
        ]}
      />
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Evolución por categoría</CardTitle>
          <CardDescription>Venta sin IVA {PER[granularity]}</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryChart periods={periods} granularity={granularity} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Detalle por categoría</CardTitle>
          <CardDescription>Montos en quetzales, sin IVA</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryTable rows={rows} range={range} />
        </CardContent>
      </Card>
    </>
  )
}
