import { Change, changeRatio } from "@/components/report-chart/change"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDisplayDate } from "@/lib/dates"
import { formatMoney } from "@/lib/format"
import { getMonthlyComparison } from "@/lib/reports/queries"

import { ComparisonChart } from "./comparison-chart"
import { ComparisonTable } from "./comparison-table"

export async function ComparisonResults({ year }: { year: number }) {
  const { rows, priorYear } = await getMonthlyComparison(year)

  // Year to date, like-for-like: this year's counted days against the same
  // days last year.
  const sales = rows.reduce((sum, row) => sum + (row.sales ?? 0), 0)
  const priorToDate = rows.reduce((sum, row) => sum + row.priorSalesToDate, 0)
  const lastCounted = rows.findLast((row) => row.days > 0)
  const complete = rows.every((row) => row.days === row.periodDays)

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>
            Venta mensual: {year} vs. {priorYear}
          </CardTitle>
          <CardDescription>
            Enero a diciembre, sin IVA.{" "}
            {complete
              ? "Ambos años completos."
              : lastCounted
                ? `${priorYear} completo; ${year} hasta el ${formatDisplayDate(lastCounted.start.slice(0, 8) + String(lastCounted.days).padStart(2, "0"))}.`
                : `${year} aún no tiene ventas.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ComparisonChart rows={rows} year={year} priorYear={priorYear} />
        </CardContent>
        {sales > 0 && (
          <CardFooter className="flex-col items-start gap-1">
            <p className="text-sm font-medium">
              {complete ? "En el año" : "En lo que va del año"}:{" "}
              <Change ratio={changeRatio(sales, priorToDate)} /> vs. {priorYear}
            </p>
            <p className="text-muted-foreground">
              {formatMoney(sales)} en {year}, contra {formatMoney(priorToDate)}{" "}
              en los mismos días de {priorYear}.
            </p>
          </CardFooter>
        )}
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Detalle por mes</CardTitle>
          <CardDescription>
            Montos en quetzales, sin IVA. La variación de un mes en curso
            compara los mismos días de ambos años.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ComparisonTable rows={rows} year={year} priorYear={priorYear} />
        </CardContent>
      </Card>
    </>
  )
}

/** Same shape as the results, so nothing jumps when they arrive. */
export function ComparisonSkeleton() {
  return (
    <>
      <span className="sr-only" role="status">
        Cargando reporte…
      </span>
      {[72, 96].map((height) => (
        <Card key={height} aria-busy="true">
          <CardHeader>
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="w-full" style={{ height: height * 4 }} />
          </CardContent>
        </Card>
      ))}
    </>
  )
}
