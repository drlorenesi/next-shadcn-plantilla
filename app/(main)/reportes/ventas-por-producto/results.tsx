import { ReportSummary } from "@/components/report-summary"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatInteger, formatMoney, formatPercent } from "@/lib/format"
import { ABC_LIMITS, TARGET_MARGIN } from "@/lib/reports/config"
import { getSalesByProduct } from "@/lib/reports/queries"
import type { DateRange } from "@/lib/validation"

import { isFlagged, medianSales } from "./analysis"
import { MarginScatter } from "./margin-scatter"
import { ParetoChart } from "./pareto-chart"
import { ProductChart } from "./product-chart"
import { ProductTable } from "./product-table"

export async function ProductResults({ range }: { range: DateRange }) {
  const { rows, generatedAt } = await getSalesByProduct(range)

  const sum = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((total, row) => total + pick(row), 0)
  const sales = sum((row) => row.totalSales)
  const profit = sum((row) => row.profit)
  const units = sum((row) => row.units)

  // Pareto: how few products make most of the sales (rows are best first).
  const sold = rows.filter((row) => row.totalSales > 0)
  const classA = sold.filter((row) => row.abc === "A")
  const classAShare = classA.at(-1)?.cumulativeShare ?? 0

  // Products that sell a lot but earn little: worth a price or cost review.
  const median = medianSales(rows)
  const flagged = sold.filter((row) => isFlagged(row, median))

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
          <CardTitle>Concentración de la venta (ABC)</CardTitle>
          <CardDescription>
            Participación de cada producto y % acumulado. Clase A: hasta el{" "}
            {formatPercent(ABC_LIMITS.A)} de la venta; B: hasta el{" "}
            {formatPercent(ABC_LIMITS.B)}; C: el resto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ParetoChart rows={rows} />
        </CardContent>
        {classA.length > 0 && (
          <CardFooter className="flex-col items-start gap-1">
            <p className="text-sm font-medium">
              {classA.length} de {sold.length} productos (
              {formatPercent(classA.length / sold.length)}) generan el{" "}
              {formatPercent(classAShare)} de la venta.
            </p>
            <p className="text-muted-foreground">
              Son los que más conviene cuidar: inventario, precio y
              disponibilidad.
            </p>
          </CardFooter>
        )}
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Venta vs. margen</CardTitle>
          <CardDescription>
            Cada punto es un producto. A la derecha de la mediana y bajo la meta
            de {formatPercent(TARGET_MARGIN)}: vende mucho, pero deja poco
            margen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MarginScatter rows={rows} />
        </CardContent>
        {flagged.length > 0 && (
          <CardFooter className="flex-col items-start gap-1">
            <p className="text-sm font-medium">Para revisar precio o costo</p>
            <p className="text-muted-foreground">
              {flagged
                .slice(0, 3)
                .map((row) => row.description.split(" - ")[0])
                .join(" · ")}
              {flagged.length > 3 ? ` y ${flagged.length - 3} más` : ""}
            </p>
          </CardFooter>
        )}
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
