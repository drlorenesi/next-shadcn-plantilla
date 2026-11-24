import { ReportSummary } from "@/components/report-summary"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatInteger, formatMoney, formatPercent } from "@/lib/format"
import { getSalesByProduct } from "@/lib/reports/queries"
import type { DateRange } from "@/lib/validation"

import { ProductChart } from "./product-chart"
import { ProductTable } from "./product-table"

export async function ProductResults({ range }: { range: DateRange }) {
  const { rows, generatedAt } = await getSalesByProduct(range)

  const sum = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((total, row) => total + pick(row), 0)
  const sales = sum((row) => row.totalSales)
  const profit = sum((row) => row.profit)
  const units = sum((row) => row.units)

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
          { label: "Unidades vendidas", value: formatInteger(units) },
        ]}
      />
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Los 10 productos más vendidos</CardTitle>
          <CardDescription>Por venta total sin IVA</CardDescription>
        </CardHeader>
        <CardContent>
          <ProductChart rows={rows} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Detalle por producto</CardTitle>
          <CardDescription>
            Montos en quetzales, sin IVA salvo el precio promedio
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductTable rows={rows} range={range} />
        </CardContent>
      </Card>
    </>
  )
}
