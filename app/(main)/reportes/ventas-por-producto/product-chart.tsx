"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  formatInteger,
  formatMoney,
  formatMoneyCompact,
  formatPercent,
} from "@/lib/format"
import { useMediaQuery } from "@/hooks/use-media-query"
import type { ProductSalesRow } from "@/lib/reports/types"

const TOP = 10
/**
 * Axis width and label length (labels longer than this are cut with "…"; the
 * tooltip has the full name). Phones get a narrower axis so bars stay visible.
 */
const AXIS = {
  wide: { width: 170, chars: 26 },
  narrow: { width: 112, chars: 16 },
}

const config = {
  totalSales: { label: "Venta total", color: "var(--chart-1)" },
} satisfies ChartConfig

// Axis label: the product name without the pack ("Galleta de avena 30 g -
// Caja de 24 unidades" → "Galleta de avena 30 g"), on one line.
function shortName(description: string, chars: number) {
  const name = description.split(" - ")[0]
  return name.length > chars ? `${name.slice(0, chars - 1)}…` : name
}

export function ProductChart({ rows }: { rows: ProductSalesRow[] }) {
  const axis = useMediaQuery("(min-width: 640px)") ? AXIS.wide : AXIS.narrow
  const top = React.useMemo(
    () =>
      [...rows]
        .filter((row) => row.totalSales > 0)
        .sort((a, b) => b.totalSales - a.totalSales)
        .slice(0, TOP)
        // Each bar a step of the ordinal blue ramp: the top seller gets the
        // most emphasis (darkest in light mode, lightest in dark). Length
        // already shows the value; the shade repeats the rank.
        .map((row, i, list) => ({
          ...row,
          fill: `var(--chart-seq-${TOP - Math.round((i * (TOP - 1)) / Math.max(list.length - 1, 1))})`,
        })),
    [rows]
  )

  if (!top.length) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height: top.length * 34 + 16 }}
    >
      <BarChart
        accessibilityLayer
        data={top}
        layout="vertical"
        margin={{ left: 0, right: 64, top: 0, bottom: 0 }}
        barCategoryGap={6}
      >
        <CartesianGrid horizontal={false} />
        <XAxis type="number" dataKey="totalSales" hide />
        {/* Names sit on the axis, not over the bars, so they stay legible
            whatever a bar's length. */}
        <YAxis
          type="category"
          dataKey="description"
          width={axis.width}
          tickLine={false}
          axisLine={false}
          interval={0}
          // A custom tick, because Recharts wraps default ticks to the axis
          // width, splitting names over two cramped lines.
          tick={({ x, y, payload }) => (
            <text
              x={x}
              y={y}
              dy={4}
              textAnchor="end"
              className="fill-muted-foreground"
            >
              {shortName(String(payload.value), axis.chars)}
            </text>
          )}
        />
        <ChartTooltip
          cursor={false}
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as ProductSalesRow | undefined
            if (!active || !row) return null
            return <ProductTooltip row={row} />
          }}
        />
        <Bar
          dataKey="totalSales"
          // No fill: each row carries its own (see `top`).
          radius={4}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="totalSales"
            position="right"
            offset={8}
            className="fill-foreground tabular-nums"
            formatter={(value) => formatMoneyCompact(Number(value))}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

function ProductTooltip({ row }: { row: ProductSalesRow }) {
  const lines = [
    ["Venta total", formatMoney(row.totalSales)],
    ["Utilidad", formatMoney(row.profit)],
    ["Margen", formatPercent(row.margin)],
    ["Unidades", formatInteger(row.units)],
  ]
  return (
    <div className="grid max-w-64 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div className="font-medium">{row.description}</div>
      {lines.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 tabular-nums">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium">{value}</span>
        </div>
      ))}
    </div>
  )
}
