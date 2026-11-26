import { PER_PERIOD } from "@/components/report-chart/periods"
import { ReportSummary } from "@/components/report-summary"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatMoney, formatPercent } from "@/lib/format"
import { TARGET_MARGIN } from "@/lib/reports/config"
import { getSalesTrend } from "@/lib/reports/queries"
import type { DateRange } from "@/lib/validation"

import { GoalChart } from "./goal-chart"
import { GoalRadial } from "./goal-radial"
import { MarginChart } from "./margin-chart"
import { SalesVsPriorChart } from "./sales-vs-prior-chart"
import { TrendTable } from "./trend-table"

/** "+8.3 %" / "−2.1 %" for KPI values. */
function signedPercent(ratio: number) {
  return `${ratio >= 0 ? "+" : "−"}${formatPercent(Math.abs(ratio))}`
}

export async function TrendResults({ range }: { range: DateRange }) {
  const { rows, granularity, summary, generatedAt } = await getSalesTrend(range)
  const { sales, profit, priorSalesToDate, goalToDate, goal, projectedSales } =
    summary

  const goalProgress = goalToDate ? sales / goalToDate : null
  const outlook =
    projectedSales !== null && goal
      ? `Al ritmo actual, el periodo cerraría en ${formatMoney(projectedSales)}: el ${formatPercent(projectedSales / goal)} de la meta (${formatMoney(goal)}).`
      : goal && sales
        ? `El periodo cerró en ${formatMoney(sales)}: el ${formatPercent(sales / goal)} de la meta (${formatMoney(goal)}).`
        : null

  return (
    <>
      <ReportSummary
        range={range}
        generatedAt={generatedAt}
        stats={[
          { label: "Venta sin IVA", value: formatMoney(sales) },
          {
            label: "vs. año anterior",
            value: priorSalesToDate
              ? signedPercent(sales / priorSalesToDate - 1)
              : "—",
            hint: `${formatMoney(priorSalesToDate)} el año anterior`,
          },
          {
            label: "Avance de meta",
            value: goalProgress === null ? "—" : formatPercent(goalProgress),
            hint: `Meta a la fecha: ${formatMoney(goalToDate)}`,
          },
          {
            label: "Margen",
            value: sales ? formatPercent(profit / sales) : "—",
            hint: `Meta: ${formatPercent(TARGET_MARGIN)}`,
          },
        ]}
      />
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Venta vs. año anterior</CardTitle>
          <CardDescription>
            Venta sin IVA {PER_PERIOD[granularity]}, comparada con los mismos
            días de la semana del año anterior
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SalesVsPriorChart rows={rows} granularity={granularity} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Avance contra meta</CardTitle>
          <CardDescription>
            Venta acumulada sin IVA. La meta es la venta del año anterior más un
            crecimiento esperado.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {outlook && <p className="text-sm font-medium">{outlook}</p>}
          {/* The radial answers "where are we?"; the curve, "how did we get
              here, and where are we heading?". Side by side on md. */}
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
            <GoalRadial sales={sales} goalToDate={goalToDate} goal={goal} />
            <GoalChart rows={rows} granularity={granularity} />
          </div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Margen bruto</CardTitle>
          <CardDescription>
            Utilidad sobre venta {PER_PERIOD[granularity]}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MarginChart rows={rows} granularity={granularity} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Detalle por periodo</CardTitle>
          <CardDescription>
            Montos en quetzales, sin IVA. El año anterior cuenta los mismos días
            que el periodo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TrendTable rows={rows} granularity={granularity} range={range} />
        </CardContent>
      </Card>
    </>
  )
}
