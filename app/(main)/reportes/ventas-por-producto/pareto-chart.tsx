"use client"

import * as React from "react"
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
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
import { ABC_LIMITS } from "@/lib/reports/config"
import type { ProductSalesRow } from "@/lib/reports/types"

import { ABC_COLORS, ABC_LABELS } from "./analysis"

// The cumulative curve is a different measure from the bars, so a different
// hue; both share one % axis (never two axes).
const CUMULATIVE = "var(--chart-2)"
const CUT = "var(--muted-foreground)"

const config = {
  share: { label: "Participación" },
  cumulativeShare: { label: "% acumulado", color: CUMULATIVE },
} satisfies ChartConfig

const tickPercent = new Intl.NumberFormat(APP_LOCALE, {
  style: "percent",
  maximumFractionDigits: 0,
})

type Point = ProductSalesRow & { rank: number }

/**
 * Pareto: every product with sales, best first. Bars are each product's
 * share of sales and the line is the running total, on the same 0–100 %
 * axis, with the ABC cut-offs as dashed thresholds.
 */
export function ParetoChart({ rows }: { rows: ProductSalesRow[] }) {
  const points = React.useMemo(
    () =>
      rows
        .filter((row) => row.totalSales > 0)
        .sort((a, b) => b.totalSales - a.totalSales)
        .map((row, i): Point => ({ ...row, rank: i + 1 })),
    [rows]
  )

  if (!points.length) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  const counts = { A: 0, B: 0, C: 0 }
  for (const point of points) counts[point.abc] += 1

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <ComposedChart
          accessibilityLayer
          data={points}
          margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
          barCategoryGap={1}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="rank"
            tickLine={false}
            axisLine={false}
            tick={false}
            height={20}
            label={{
              value: "Productos, de mayor a menor venta →",
              position: "insideBottom",
              className: "fill-muted-foreground text-xs",
            }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            domain={[0, 1]}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            tickFormatter={(value) => tickPercent.format(Number(value))}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as Point | undefined
              if (!active || !point) return null
              return <ParetoTooltip point={point} />
            }}
          />
          {(["A", "B"] as const).map((cls) => (
            <ReferenceLine
              key={cls}
              y={ABC_LIMITS[cls]}
              stroke={CUT}
              strokeDasharray="5 4"
              label={{
                value: tickPercent.format(ABC_LIMITS[cls]),
                position: "insideBottomRight",
                className: "fill-muted-foreground text-xs",
              }}
            />
          ))}
          <Bar
            dataKey="share"
            radius={4}
            maxBarSize={24}
            isAnimationActive={false}
          >
            {points.map((point) => (
              <Cell key={point.code} fill={ABC_COLORS[point.abc]} />
            ))}
          </Bar>
          <Line
            dataKey="cumulativeShare"
            stroke="var(--color-cumulativeShare)"
            strokeWidth={2}
            strokeLinejoin="round"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ChartContainer>

      <ul
        className="flex flex-wrap justify-center gap-x-4 gap-y-1.5"
        aria-label="Leyenda"
      >
        {(["A", "B", "C"] as const).map((cls) => (
          <li key={cls} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-sm"
              style={{ background: ABC_COLORS[cls] }}
            />
            {ABC_LABELS[cls]} ({counts[cls]})
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <svg aria-hidden="true" width="14" height="4" className="shrink-0">
            <line
              x1="1"
              y1="2"
              x2="13"
              y2="2"
              stroke={CUMULATIVE}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          % acumulado
        </li>
      </ul>
    </div>
  )
}

function ParetoTooltip({ point }: { point: Point }) {
  const lines = [
    ["Venta total", formatMoney(point.totalSales)],
    ["Participación", formatPercent(point.share)],
    ["% acumulado", formatPercent(point.cumulativeShare)],
  ]
  return (
    <div className="grid max-w-64 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div className="font-medium">{point.description}</div>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-sm"
          style={{ background: ABC_COLORS[point.abc] }}
        />
        {ABC_LABELS[point.abc]} · puesto {point.rank}
      </div>
      {lines.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 tabular-nums">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium">{value}</span>
        </div>
      ))}
    </div>
  )
}
