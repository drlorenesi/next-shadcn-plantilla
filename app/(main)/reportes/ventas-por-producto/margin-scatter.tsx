"use client"

import * as React from "react"
import {
  CartesianGrid,
  ReferenceLine,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  APP_LOCALE,
  formatInteger,
  formatMoney,
  formatMoneyCompact,
  formatPercent,
} from "@/lib/format"
import { TARGET_MARGIN } from "@/lib/reports/config"
import { useMediaQuery } from "@/hooks/use-media-query"
import type { ProductSalesRow } from "@/lib/reports/types"

import { isFlagged, medianSales } from "./analysis"

// Emphasis: the products that need attention in the accent, the rest gray.
const FLAGGED = "var(--chart-1)"
const REST = "var(--chart-other)"
const THRESHOLD = "var(--muted-foreground)"

const config = {
  totalSales: { label: "Venta total" },
  margin: { label: "Margen" },
} satisfies ChartConfig

const tickPercent = new Intl.NumberFormat(APP_LOCALE, {
  style: "percent",
  maximumFractionDigits: 0,
})

type Point = ProductSalesRow & { flagged: boolean }

/** A dot with a 2px card ring, and a larger invisible hit area. */
function Dot(props: unknown) {
  const { cx, cy, payload } = props as {
    cx?: number
    cy?: number
    payload: Point
  }
  if (cx === undefined || cy === undefined) return <g />
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill="transparent" />
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={payload.flagged ? FLAGGED : REST}
        stroke="var(--card)"
        strokeWidth={2}
      />
    </g>
  )
}

/**
 * Each product by sales (x) and margin (y). The dashed lines are the margin
 * target and the median sales: products right of the median and below the
 * target sell a lot but earn little, so they're highlighted.
 */
export function MarginScatter({ rows }: { rows: ProductSalesRow[] }) {
  const wide = useMediaQuery("(min-width: 640px)")
  const median = React.useMemo(() => medianSales(rows), [rows])
  const points = React.useMemo(
    () =>
      rows
        .filter((row) => row.totalSales > 0)
        .map((row): Point => ({ ...row, flagged: isFlagged(row, median) }))
        // Flagged dots last, so they draw on top of the gray ones.
        .sort((a, b) => Number(a.flagged) - Number(b.flagged)),
    [rows, median]
  )

  if (!points.length) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  const flagged = points.filter((point) => point.flagged).length

  // Powers of ten around the data, for the log axis.
  const sales = points.map((point) => point.totalSales)
  const minPower = Math.floor(Math.log10(Math.min(...sales)))
  const maxPower = Math.ceil(Math.log10(Math.max(...sales)))
  const xTicks = Array.from(
    { length: maxPower - minPower + 1 },
    (_, i) => 10 ** (minPower + i)
  )
  const xDomain = [xTicks[0], xTicks.at(-1) ?? 10 ** maxPower]
  const margins = points.map((point) => point.margin)
  const low = Math.floor(Math.min(...margins, TARGET_MARGIN) * 10) / 10
  const high = Math.ceil(Math.max(...margins, TARGET_MARGIN) * 10) / 10
  const ticks: number[] = []
  for (let t = Math.max(0, low); t <= high + 1e-9; t += 0.1) {
    ticks.push(Math.round(t * 10) / 10)
  }

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-80 w-full">
        <ScatterChart
          accessibilityLayer
          margin={{ left: 0, right: 12, top: 8, bottom: 0 }}
        >
          <CartesianGrid />
          {/* Log scale: a few products sell 1,000× more than the slow
              movers, so a linear axis piles most dots against the left edge.
              Each tick is ten times the previous one. */}
          <XAxis
            type="number"
            dataKey="totalSales"
            name="Venta total"
            scale="log"
            domain={xDomain}
            ticks={xTicks}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value) => formatMoneyCompact(Number(value))}
          />
          <YAxis
            type="number"
            dataKey="margin"
            name="Margen"
            tickLine={false}
            axisLine={false}
            width={44}
            domain={[ticks[0], ticks.at(-1) ?? high]}
            ticks={ticks}
            tickFormatter={(value) => tickPercent.format(Number(value))}
          />
          <ChartTooltip
            cursor={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as Point | undefined
              if (!active || !point) return null
              return <PointTooltip point={point} />
            }}
          />
          <ReferenceLine
            y={TARGET_MARGIN}
            stroke={THRESHOLD}
            strokeDasharray="5 4"
            label={{
              value: `Meta ${formatPercent(TARGET_MARGIN)}`,
              position: "insideBottomRight",
              className: "fill-muted-foreground text-xs",
            }}
          />
          <ReferenceLine
            x={median}
            stroke={THRESHOLD}
            strokeDasharray="5 4"
            label={
              wide
                ? {
                    value: "Mediana de venta",
                    position: "insideTopLeft",
                    className: "fill-muted-foreground text-xs",
                  }
                : undefined
            }
          />
          <Scatter data={points} shape={Dot} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>

      <ul
        className="flex flex-wrap justify-center gap-x-4 gap-y-1.5"
        aria-label="Leyenda"
      >
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: FLAGGED }}
          />
          Venta alta, margen bajo la meta ({flagged})
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: REST }}
          />
          Resto ({points.length - flagged})
        </li>
      </ul>
    </div>
  )
}

function PointTooltip({ point }: { point: Point }) {
  const lines = [
    ["Venta total", formatMoney(point.totalSales)],
    ["Margen", formatPercent(point.margin)],
    ["Utilidad", formatMoney(point.profit)],
    ["Unidades", formatInteger(point.units)],
  ]
  return (
    <div className="grid max-w-64 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div className="font-medium">{point.description}</div>
      <div className="text-muted-foreground">{point.category}</div>
      {lines.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 tabular-nums">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium">{value}</span>
        </div>
      ))}
    </div>
  )
}
