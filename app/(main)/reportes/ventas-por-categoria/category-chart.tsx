"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  periodAxisLabel,
  periodTickInterval,
  periodPartial,
  periodTitle,
} from "@/components/report-chart/periods"
import { formatMoney, formatMoneyCompact } from "@/lib/format"
import { useMediaQuery } from "@/hooks/use-media-query"
import type { CategoryPeriod, Granularity } from "@/lib/reports/types"

import {
  FEATURED_CATEGORIES,
  OTHER_COLOR,
  isFeaturedCategory,
} from "./category-colors"

/** Rounded corners at the outer ends of each column. */
const RADIUS = 4
/**
 * Fill opacity of a partial period's column: same hues (identity stays), but
 * visibly "not the whole period", so a short column isn't read as a bad one.
 */
const PARTIAL_OPACITY = 0.4

type Series = { key: string; name: string; color: string }

type Column = {
  key: string
  label: string
  title: string
  span?: string
  /** "3 de 7 días" when the period is partial (see CategoryPeriod). */
  partial?: string
  total: number
  [series: string]: number | string | undefined
}

// Featured categories keep their slot (s1…s7) and color whatever the range;
// every other category sums into "otros", stacked last (on top).
function toColumns(
  periods: CategoryPeriod[],
  granularity: Granularity,
  names: Record<string, string>
) {
  const others = new Set<string>()
  let total = 0

  const columns = periods.map((period) => {
    const column: Column = {
      key: period.key,
      label: periodAxisLabel(period, granularity),
      ...periodTitle(period, granularity),
      partial: periodPartial(period),
      total: 0,
    }
    FEATURED_CATEGORIES.forEach((category, i) => {
      column[`s${i + 1}`] = period.values[category.code] ?? 0
    })
    column.otros = 0
    for (const [category, value] of Object.entries(period.values)) {
      if (!isFeaturedCategory(category)) {
        others.add(category)
        column.otros += value
      }
      column.total += value
    }
    total += column.total
    return column
  })

  const series: Series[] = [
    ...FEATURED_CATEGORIES.map((category, i) => ({
      key: `s${i + 1}`,
      name: names[category.code] ?? category.code,
      color: category.color,
    })),
    ...(others.size
      ? [{ key: "otros", name: `Otros (${others.size})`, color: OTHER_COLOR }]
      : []),
  ]
  const config = Object.fromEntries(
    series.map((s) => [s.key, { label: s.name, color: s.color }])
  ) satisfies ChartConfig

  const hasPartial = columns.some((column) => column.partial)

  return { columns, series, config, total, hasPartial }
}

/**
 * A stacked segment whose corners are rounded only where it is the end of
 * its column (the lowest or highest segment with a value), so each column
 * reads as one bar. The 2px card-colored stroke is the gap between segments.
 * Partial periods are drawn lighter (PARTIAL_OPACITY).
 */
function segmentShape(seriesKey: string, series: Series[]) {
  return function Segment(props: unknown) {
    const { x, y, width, height, fill, payload } = props as {
      x: number
      y: number
      width: number
      height: number
      fill: string
      payload: Column
    }
    if (!height || height <= 0) return <g />
    const filled = series.filter((s) => Number(payload[s.key]) > 0)
    const top = filled.at(-1)?.key === seriesKey
    const bottom = filled[0]?.key === seriesKey
    const r = Math.min(RADIUS, width / 2, height / 2)
    const rt = top ? r : 0
    const rb = bottom ? r : 0
    const d = [
      `M${x},${y + rt}`,
      `a${rt},${rt} 0 0 1 ${rt},${-rt}`,
      `h${width - 2 * rt}`,
      `a${rt},${rt} 0 0 1 ${rt},${rt}`,
      `v${height - rt - rb}`,
      `a${rb},${rb} 0 0 1 ${-rb},${rb}`,
      `h${-(width - 2 * rb)}`,
      `a${rb},${rb} 0 0 1 ${-rb},${-rb}`,
      "Z",
    ].join("")
    return (
      <path
        d={d}
        fill={fill}
        fillOpacity={payload.partial ? PARTIAL_OPACITY : 1}
        stroke="var(--card)"
        strokeWidth={2}
      />
    )
  }
}

export function CategoryChart({
  periods,
  granularity,
  categoryNames,
}: {
  periods: CategoryPeriod[]
  granularity: Granularity
  categoryNames: Record<string, string>
}) {
  const wide = useMediaQuery("(min-width: 640px)")
  const { columns, series, config, total, hasPartial } = React.useMemo(
    () => toColumns(periods, granularity, categoryNames),
    [periods, granularity, categoryNames]
  )
  const shapes = React.useMemo(
    () =>
      Object.fromEntries(
        series.map((s) => [s.key, segmentShape(s.key, series)])
      ),
    [series]
  )

  if (!total) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <BarChart
          accessibilityLayer
          data={columns}
          margin={{ left: 0, right: 0, top: 8, bottom: 0 }}
          barCategoryGap="18%"
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={periodTickInterval(columns.length, wide)}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={wide ? 72 : 56}
            tickFormatter={(value) => formatMoneyCompact(Number(value))}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              const column = payload?.[0]?.payload as Column | undefined
              if (!active || !column) return null
              return <ColumnTooltip column={column} series={series} />
            }}
          />
          {series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              stackId="ventas"
              fill={`var(--color-${s.key})`}
              shape={shapes[s.key]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>

      {/* Legend in stack order (bottom segment first): identity never relies
          on color alone, and it works on touch screens. */}
      <ul
        className="flex flex-wrap justify-center gap-x-4 gap-y-1.5"
        aria-label="Leyenda"
      >
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-sm"
              style={{ background: s.color }}
            />
            {s.name}
          </li>
        ))}
        {hasPartial && (
          <li className="flex items-center gap-1.5 text-muted-foreground">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-sm"
              // A series hue, lightened like a partial column (a gray
              // swatch would read as "Otros").
              style={{
                background: FEATURED_CATEGORIES[0].color,
                opacity: PARTIAL_OPACITY,
              }}
            />
            Más claro: periodo parcial
          </li>
        )}
      </ul>
    </div>
  )
}

function ColumnTooltip({
  column,
  series,
}: {
  column: Column
  series: Series[]
}) {
  // Top segment first, matching what the eye sees in the column.
  const lines = [...series].reverse().filter((s) => Number(column[s.key]) > 0)
  return (
    <div className="grid min-w-52 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div>
        <div className="font-medium first-letter:uppercase">{column.title}</div>
        {column.span && (
          <div className="text-muted-foreground">{column.span}</div>
        )}
        {column.partial && (
          <div className="text-muted-foreground">
            Periodo parcial: {column.partial}
          </div>
        )}
      </div>
      {lines.length ? (
        <>
          {lines.map((s) => (
            <div key={s.key} className="flex items-center gap-2 tabular-nums">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm"
                style={{ background: s.color }}
              />
              <span className="flex-1 text-muted-foreground">{s.name}</span>
              <span>{formatMoney(Number(column[s.key]))}</span>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t pt-1 font-medium tabular-nums">
            <span>Total</span>
            <span>{formatMoney(column.total)}</span>
          </div>
        </>
      ) : (
        <div className="text-muted-foreground">Sin ventas</div>
      )}
    </div>
  )
}
