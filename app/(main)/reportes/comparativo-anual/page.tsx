import type { Metadata } from "next"
import * as React from "react"
import { TriangleAlertIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { YearNav } from "@/components/year-nav"
import { todayISO } from "@/lib/dates"
import { parseYearParam } from "@/lib/reports/params"

import { ComparisonResults, ComparisonSkeleton } from "./results"

export const metadata: Metadata = { title: "Comparativo anual" }

export default async function Page(
  props: PageProps<"/reportes/comparativo-anual">
) {
  const today = todayISO()
  const currentYear = Number(today.slice(0, 4))
  const params = parseYearParam(await props.searchParams, today)
  const year = params.status === "valid" ? params.year : currentYear

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Comparativo anual
          </h1>
          <p className="text-sm text-muted-foreground">
            Venta de cada mes contra el mismo mes del año anterior.
          </p>
        </div>
        <YearNav
          basePath="/reportes/comparativo-anual"
          year={year}
          currentYear={currentYear}
        />
      </div>

      {params.status === "invalid" ? (
        <Empty className="border border-destructive/30">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="text-destructive">
              <TriangleAlertIcon />
            </EmptyMedia>
            <EmptyTitle>El año del enlace no es válido</EmptyTitle>
            <EmptyDescription>
              {params.error} Elige otro año con las flechas.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        // A new key per year shows the skeleton again for each query.
        <React.Suspense key={year} fallback={<ComparisonSkeleton />}>
          <ComparisonResults year={year} />
        </React.Suspense>
      )}
    </div>
  )
}
