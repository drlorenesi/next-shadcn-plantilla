import * as React from "react"
import { CalendarRangeIcon, TriangleAlertIcon } from "lucide-react"

import { ReportFilters } from "@/components/report-filters"
import { ReportSkeleton } from "@/components/report-skeleton"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { startOfMonthISO, todayISO } from "@/lib/dates"
import { parseRangeParams } from "@/lib/reports/params"
import type { DateRange } from "@/lib/validation"

type ReportPageProps = {
  title: string
  description: string
  searchParams: Record<string, string | string[] | undefined>
  /**
   * Async Server Component that loads and shows the report for a range. It
   * renders a fragment straight into the frame's grid: a `ReportSummary`
   * first (beside the form on lg), then cards with `lg:col-span-2`.
   */
  children: (range: DateRange) => React.ReactNode
}

/**
 * Frame shared by the date-range reports: title, filter form, and below it
 * an empty state (no range yet), an inline error (invalid URL), or the
 * results streaming in behind a skeleton. On lg the form sits in a narrow
 * first column, so the results' summary fills the space beside it.
 */
export function ReportPage({
  title,
  description,
  searchParams,
  children,
}: ReportPageProps) {
  const params = parseRangeParams(searchParams)
  const today = todayISO()
  const current = params.status === "valid" ? params.range : null
  const defaultValues = current ?? {
    inicio: startOfMonthISO(today),
    fin: today,
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <ReportFilters
          defaultValues={defaultValues}
          current={current}
          today={today}
        />

        {params.status === "empty" && (
          <Empty className="border lg:col-span-2">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarRangeIcon />
              </EmptyMedia>
              <EmptyTitle>Elige un periodo</EmptyTitle>
              <EmptyDescription>
                Ajusta las fechas de inicio y fin, y presiona Consultar para ver
                el reporte.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {params.status === "invalid" && (
          <Empty className="border border-destructive/30 lg:col-span-2">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="text-destructive">
                <TriangleAlertIcon />
              </EmptyMedia>
              <EmptyTitle>El periodo del enlace no es válido</EmptyTitle>
              <EmptyDescription>
                {params.errors.join(" ")} Corrige las fechas y presiona
                Consultar.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {params.status === "valid" && (
          // A new key per range shows the skeleton again for each query.
          // Suspense adds no element, so the results land in the grid.
          <React.Suspense
            key={`${params.range.inicio}_${params.range.fin}`}
            fallback={<ReportSkeleton />}
          >
            {children(params.range)}
          </React.Suspense>
        )}
      </div>
    </div>
  )
}
