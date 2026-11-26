"use client"

import * as React from "react"
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatMoney, formatMoneyCompact, formatPercent } from "@/lib/format"
import { useMediaQuery } from "@/hooks/use-media-query"
import { periodTickInterval } from "@/components/report-chart/periods"
import type { Granularity, TrendPeriod } from "@/lib/reports/types"

import {
  AXIS_WIDTH,
  ChartLegend,
  DASH,
  LINE,
  TooltipFrame,
  TooltipRow,
  toPoints,
  type TrendPoint,
} from "./chart-parts"

const ACTUAL = "var(--chart-1)"
// The goal is a reference, not data: a text-toned dashed line.
const GOAL = "var(--muted-foreground)"

const config = {
  cumulativeSales: { label: "Venta acumulada", color: ACTUAL },
  projection: { label: "Proyección", color: ACTUAL },
  cumulativeGoal: { label: "Meta", color: GOAL },
} satisfies ChartConfig

export function GoalChart({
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
  const hasProjection = points.some((p) => p.projection !== null)

  if (!points.some((p) => p.cumulativeSales)) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <ComposedChart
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
              return <GoalTooltip point={point} />
            }}
          />
          {/* A ~10% wash under the actual line: the running total "fills up". */}
          <Area
            {...LINE}
            type="linear"
            dataKey="cumulativeSales"
            stroke="var(--color-cumulativeSales)"
            fill="var(--color-cumulativeSales)"
            fillOpacity={0.1}
          />
          <Line
            {...LINE}
            dataKey="cumulativeGoal"
            stroke="var(--color-cumulativeGoal)"
            strokeDasharray={DASH}
          />
          <Line
            {...LINE}
            dataKey="projection"
            stroke="var(--color-projection)"
            strokeDasharray={DASH}
          />
        </ComposedChart>
      </ChartContainer>
      <ChartLegend
        items={[
          { name: "Venta acumulada", color: ACTUAL },
          ...(hasProjection
            ? [{ name: "Proyección", color: ACTUAL, dashed: true }]
            : []),
          { name: "Meta", color: GOAL, dashed: true },
        ]}
      />
    </div>
  )
}

function GoalTooltip({ point }: { point: TrendPoint }) {
  const value = point.cumulativeSales ?? point.projection
  // A period that isn't over compares its sales so far with the goal so
  // far (like the KPI), not with the whole period's goal.
  const toDate = point.cumulativeSales !== null && Boolean(point.partial)
  const goal = toDate ? point.cumulativeGoalToDate : point.cumulativeGoal
  return (
    <TooltipFrame point={point}>
      {point.cumulativeSales !== null ? (
        <TooltipRow
          color={ACTUAL}
          name="Venta acumulada"
          value={formatMoney(point.cumulativeSales)}
        />
      ) : (
        point.projection !== null && (
          <TooltipRow
            color={ACTUAL}
            dashed
            name="Proyección"
            value={formatMoney(point.projection)}
          />
        )
      )}
      <TooltipRow
        color={GOAL}
        dashed
        name={toDate ? "Meta a la fecha" : "Meta"}
        value={formatMoney(goal)}
      />
      {value !== null && goal > 0 && (
        <div className="flex justify-between gap-4 border-t pt-1 font-medium tabular-nums">
          <span>Avance de meta</span>
          <span>{formatPercent(value / goal)}</span>
        </div>
      )}
    </TooltipFrame>
  )
}
