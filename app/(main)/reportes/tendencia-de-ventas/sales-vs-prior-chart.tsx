"use client"

import * as React from "react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatMoney, formatMoneyCompact } from "@/lib/format"
import { useMediaQuery } from "@/hooks/use-media-query"
import { periodTickInterval } from "@/components/report-chart/periods"
import type { Granularity, TrendPeriod } from "@/lib/reports/types"

import {
  AXIS_WIDTH,
  Change,
  ChartLegend,
  LINE,
  TooltipFrame,
  TooltipRow,
  changeRatio,
  toPoints,
  type TrendPoint,
} from "./chart-parts"

// Emphasis: this year is the accent, last year a gray reference behind it.
const CURRENT = "var(--chart-1)"
const PRIOR = "var(--chart-other)"

const config = {
  sales: { label: "Este año", color: CURRENT },
  priorSales: { label: "Año anterior", color: PRIOR },
} satisfies ChartConfig

/**
 * A hollow dot on a partial period (the range cuts it, or it isn't over
 * yet), so its lower value doesn't read as a drop in sales.
 */
function PartialDot(props: unknown) {
  const { cx, cy, payload } = props as {
    cx?: number
    cy?: number
    payload: TrendPoint
  }
  if (!payload.partial || cx === undefined || cy === undefined) return <g />
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4}
      fill="var(--card)"
      stroke={CURRENT}
      strokeWidth={2}
    />
  )
}

export function SalesVsPriorChart({
  rows,
  granularity,
}: {
  rows: TrendPeriod[]
  granularity: Granularity
}) {
  const wide = useMediaQuery("(min-width: 640px)")
  const points = React.useMemo(
    () => toPoints(rows, granularity),
    [rows, granularity]
  )
  const hasPartial = points.some((p) => p.partial && p.sales !== null)

  if (!points.some((p) => p.sales)) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <LineChart
          accessibilityLayer
          data={points}
          margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={periodTickInterval(points.length, wide)}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={wide ? AXIS_WIDTH.wide : AXIS_WIDTH.narrow}
            tickFormatter={(value) => formatMoneyCompact(Number(value))}
          />
          <ChartTooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TrendPoint | undefined
              if (!active || !point) return null
              return <SalesTooltip point={point} />
            }}
          />
          {/* Last year first, so this year draws on top. */}
          <Line
            {...LINE}
            dataKey="priorSales"
            stroke="var(--color-priorSales)"
          />
          <Line
            {...LINE}
            dataKey="sales"
            stroke="var(--color-sales)"
            dot={points.length === 1 ? { r: 4, fill: CURRENT } : PartialDot}
          />
        </LineChart>
      </ChartContainer>
      <ChartLegend
        items={[
          { name: "Este año", color: CURRENT },
          { name: "Año anterior", color: PRIOR },
        ]}
      />
      {hasPartial && (
        <p className="text-center text-muted-foreground">
          Un punto hueco es un periodo parcial: cuenta menos días.
        </p>
      )}
    </div>
  )
}

function SalesTooltip({ point }: { point: TrendPoint }) {
  return (
    <TooltipFrame point={point}>
      <TooltipRow
        color={CURRENT}
        name="Este año"
        value={
          point.sales === null ? "Sin datos aún" : formatMoney(point.sales)
        }
      />
      <TooltipRow
        color={PRIOR}
        name="Año anterior"
        value={formatMoney(point.priorSales)}
      />
      {point.sales !== null && (
        <div className="flex justify-between gap-4 border-t pt-1 font-medium tabular-nums">
          <span>{point.partial ? "Variación (mismos días)" : "Variación"}</span>
          <Change ratio={changeRatio(point.sales, point.priorSalesToDate)} />
        </div>
      )}
    </TooltipFrame>
  )
}
