import { Card, CardContent } from "@/components/ui/card"
import { formatDateTime, formatDisplayDate } from "@/lib/dates"
import type { DateRange } from "@/lib/validation"

/** "Del 01/11/2026 al 22/11/2026 · Actualizado el …" */
export function ReportPeriod({
  range,
  generatedAt,
}: {
  range: DateRange
  generatedAt: string
}) {
  return (
    <p className="text-sm text-muted-foreground">
      Del{" "}
      <span className="font-medium text-foreground">
        {formatDisplayDate(range.inicio)}
      </span>{" "}
      al{" "}
      <span className="font-medium text-foreground">
        {formatDisplayDate(range.fin)}
      </span>
      <span aria-hidden="true"> · </span>
      <span className="block sm:inline">
        Actualizado el {formatDateTime(generatedAt)}
      </span>
    </p>
  )
}

export type Stat = { label: string; value: string; hint?: string }

/** A row of headline numbers above the chart. */
export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardContent className="flex flex-col gap-1">
            <p className="text-muted-foreground">{stat.label}</p>
            <p className="text-sm font-semibold tracking-tight tabular-nums sm:text-lg">
              {stat.value}
            </p>
            {stat.hint && <p className="text-muted-foreground">{stat.hint}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
