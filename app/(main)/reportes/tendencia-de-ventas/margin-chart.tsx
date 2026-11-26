"use client"

import * as React from "react"
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { APP_LOCALE, formatMoney, formatPercent } from "@/lib/format"
import { TARGET_MARGIN } from "@/lib/reports/config"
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

const MARGIN = "var(--chart-1)"
const TARGET = "var(--muted-foreground)"

const config = {
  margin: { label: "Margen", color: MARGIN },
} satisfies ChartConfig

const tickPercent = new Intl.NumberFormat(APP_LOCALE, {
  style: "percent",
  maximumFractionDigits: 0,
})

/** Hollow dot on partial periods, like the sales chart. */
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
      stroke={MARGIN}
      strokeWidth={2}
    />
  )
}

export function MarginChart({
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
  const margins = points.flatMap((p) => (p.margin === null ? [] : [p.margin]))

  if (!margins.length) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  // Always keep the target in view, with a little air around the data.
  const low = Math.min(...margins, TARGET_MARGIN)
  const high = Math.max(...margins, TARGET_MARGIN)
  const pad = Math.max((high - low) * 0.25, 0.01)
  // Whole-percent bounds and evenly spaced ticks (1 or 2 points apart).
  const min = Math.max(0, Math.floor((low - pad) * 100))
  const max = Math.ceil((high + pad) * 100)
  const step = max - min > 6 ? 2 : 1
  const ticks: number[] = []
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) {
    ticks.push(t / 100)
  }
  const domain = [min / 100, max / 100]

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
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
            domain={domain}
            ticks={ticks}
            tickFormatter={(value) => tickPercent.format(Number(value))}
          />
          <ChartTooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TrendPoint | undefined
              if (!active || !point) return null
              return <MarginTooltip point={point} />
            }}
          />
          <ReferenceLine
            y={TARGET_MARGIN}
            stroke={TARGET}
            strokeDasharray={DASH}
            // On phones the label would sit on the line; the legend names it.
            label={
              wide
                ? {
                    value: `Meta ${formatPercent(TARGET_MARGIN)}`,
                    position: "insideTopRight",
                    className: "fill-muted-foreground text-xs",
                  }
                : undefined
            }
          />
          <Line
            {...LINE}
            dataKey="margin"
            stroke="var(--color-margin)"
            dot={points.length === 1 ? { r: 4, fill: MARGIN } : PartialDot}
          />
        </LineChart>
      </ChartContainer>
      <ChartLegend
        items={[
          { name: "Margen", color: MARGIN },
          { name: "Meta de margen", color: TARGET, dashed: true },
        ]}
      />
    </div>
  )
}

function MarginTooltip({ point }: { point: TrendPoint }) {
  return (
    <TooltipFrame point={point}>
      {point.margin === null ? (
        <div className="text-muted-foreground">Sin datos aún</div>
      ) : (
        <>
          <TooltipRow
            color={MARGIN}
            name="Margen"
            value={formatPercent(point.margin)}
          />
          <TooltipRow
            color={TARGET}
            dashed
            name="Meta"
            value={formatPercent(TARGET_MARGIN)}
          />
          <TooltipRow name="Utilidad" value={formatMoney(point.profit ?? 0)} />
          <TooltipRow name="Venta" value={formatMoney(point.sales ?? 0)} />
        </>
      )}
    </TooltipFrame>
  )
}
