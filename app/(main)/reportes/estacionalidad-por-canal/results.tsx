import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getChannelSeasonality } from "@/lib/reports/queries"

import { MONTHS, formatIndex, peakMonth } from "./months"
import { SeasonalityHeatmap } from "./seasonality-heatmap"
import { SeasonalityTable } from "./seasonality-table"

/** How many channel peaks the summary under the heatmap names. */
const PEAKS = 3

export async function SeasonalityResults({ year }: { year: number }) {
  const { rows, months } = await getChannelSeasonality(year)
  const hasSales = rows.some((row) => row.total > 0)

  // The most seasonal channels: their strongest month, strongest first.
  const peaks = rows
    .map((row) => {
      const month = peakMonth(row)
      return month === null
        ? null
        : { channel: row.channel, month, index: row.index[month] ?? 1 }
    })
    .filter((peak) => peak !== null)
    .sort((a, b) => b.index - a.index)
    .slice(0, PEAKS)

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Fuerza de cada mes por canal, {year}</CardTitle>
          <CardDescription>
            Cada celda compara la venta diaria promedio del mes con la del año
            para ese canal. La escala de abajo va de mes flojo a mes fuerte.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {hasSales ? (
            <SeasonalityHeatmap rows={rows} months={months} />
          ) : (
            <p className="py-12 text-center text-muted-foreground">
              {year} aún no tiene ventas.
            </p>
          )}
        </CardContent>
        {peaks.length > 0 && (
          <CardFooter className="flex-col items-start gap-1">
            <p className="text-sm font-medium">Picos más marcados</p>
            <p className="text-muted-foreground">
              {peaks
                .map(
                  (peak) =>
                    `${peak.channel} en ${MONTHS[peak.month].toLowerCase()} (${formatIndex(peak.index)})`
                )
                .join(" · ")}
            </p>
          </CardFooter>
        )}
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Venta por canal y mes</CardTitle>
          <CardDescription>
            Quetzales sin IVA, sin decimales. El mes pico es el de mayor venta
            diaria promedio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SeasonalityTable rows={rows} year={year} />
        </CardContent>
      </Card>
    </>
  )
}

/** Same shape as the results, so nothing jumps when they arrive. */
export function SeasonalitySkeleton() {
  return (
    <>
      <span className="sr-only" role="status">
        Cargando reporte…
      </span>
      {[96, 80].map((height) => (
        <Card key={height} aria-busy="true">
          <CardHeader>
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-80 max-w-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="w-full" style={{ height: height * 4 }} />
          </CardContent>
        </Card>
      ))}
    </>
  )
}
