import { Card, CardContent } from "@/components/ui/card"
import { daysInRangeISO, formatDateTime, formatDisplayDate } from "@/lib/dates"
import type { DateRange } from "@/lib/validation"

/**
 * "Del 01/11/2026 al 23/11/2026 (23 días)" and "Actualizado el …, 16:54 hrs".
 * On lg it sits under the form, so the two lines always stack there.
 */
export function ReportPeriod({
  range,
  generatedAt,
}: {
  range: DateRange
  generatedAt: string
}) {
  const days = daysInRangeISO(range.inicio, range.fin)

  return (
    <p className="text-sm text-muted-foreground lg:col-start-1 lg:row-start-2">
      Del{" "}
      <time dateTime={range.inicio} className="font-medium text-foreground">
        {formatDisplayDate(range.inicio)}
      </time>{" "}
      al{" "}
      <time dateTime={range.fin} className="font-medium text-foreground">
        {formatDisplayDate(range.fin)}
      </time>{" "}
      ({days} {days === 1 ? "día" : "días"})
      <span aria-hidden="true" className="hidden sm:inline lg:hidden">
        {" · "}
      </span>
      <span className="block sm:inline lg:block">
        Actualizado el{" "}
        <time dateTime={generatedAt}>{formatDateTime(generatedAt)} hrs</time>
      </span>
    </p>
  )
}

export type Stat = { label: string; value: string; hint?: string }

/**
 * Period line and headline numbers, as two items of `ReportPage`'s grid: on
 * lg the period goes under the form and the stats fill column 2 beside both.
 * Elsewhere they stack in this order below the form.
 */
export function ReportSummary({
  range,
  generatedAt,
  stats,
}: {
  range: DateRange
  generatedAt: string
  stats: Stat[]
}) {
  return (
    <>
      <ReportPeriod range={range} generatedAt={generatedAt} />
      <StatGrid stats={stats} />
    </>
  )
}

/**
 * Headline numbers: 2×2 beside the form and period on lg (stretched to
 * their height), one row of 4 on md, 2×2 on phones.
 */
export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-2">
      {stats.map((stat) => (
        <Card key={stat.label} size="sm">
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
