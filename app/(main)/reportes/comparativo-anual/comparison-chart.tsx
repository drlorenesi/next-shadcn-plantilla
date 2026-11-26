"use client"

import * as React from "react"
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts"

import { Change, changeRatio } from "@/components/report-chart/change"
import {
  periodPartial,
  periodTickInterval,
} from "@/components/report-chart/periods"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { APP_LOCALE, formatMoney, formatMoneyCompact } from "@/lib/format"
import { useMediaQuery } from "@/hooks/use-media-query"
import type { MonthComparison } from "@/lib/reports/types"

// Emphasis, like the trend report: this year in the accent, last year a gray
// reference beside it. A second blue would clash with the partial month,
// which is this year's blue drawn lighter.
const CURRENT = "var(--chart-1)"
const PRIOR = "var(--chart-other)"
/** A month in progress: same hue, lighter, so it doesn't read as a bad month. */
const PARTIAL_OPACITY = 0.4

const monthShort = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "short",
  timeZone: "UTC",
})
const monthLong = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "long",
  timeZone: "UTC",
})
const utc = (iso: string) => new Date(`${iso}T12:00:00Z`)

type Point = MonthComparison & {
  label: string
  title: string
  partial?: string
}

export function ComparisonChart({
  rows,
  year,
  priorYear,
}: {
  rows: MonthComparison[]
  year: number
  priorYear: number
}) {
  const wide = useMediaQuery("(min-width: 640px)")
  const points = React.useMemo(
    () =>
      rows.map((row): Point => ({
        ...row,
        label: monthShort.format(utc(row.start)).replace(".", ""),
        title: monthLong.format(utc(row.start)),
        partial: periodPartial(row),
      })),
    [rows]
  )
  const hasPartial = points.some((p) => p.partial)

  const config = {
    priorSales: { label: String(priorYear), color: PRIOR },
    sales: { label: String(year), color: CURRENT },
  } satisfies ChartConfig

  return (
    <div className="flex flex-col gap-4">
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <BarChart
          accessibilityLayer
          data={points}
          margin={{ left: 0, right: 0, top: 8, bottom: 0 }}
          barCategoryGap="20%"
          barGap={2}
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
            width={wide ? 72 : 56}
            tickFormatter={(value) => formatMoneyCompact(Number(value))}
          />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as Point | undefined
              if (!active || !point) return null
              return (
                <MonthTooltip point={point} year={year} priorYear={priorYear} />
              )
            }}
          />
          {/* Last year on the left of each pair, reading left to right. */}
          <Bar
            dataKey="priorSales"
            fill="var(--color-priorSales)"
            radius={4}
            maxBarSize={24}
            isAnimationActive={false}
          />
          <Bar
            dataKey="sales"
            fill="var(--color-sales)"
            radius={4}
            maxBarSize={24}
            isAnimationActive={false}
          >
            {points.map((point) => (
              <Cell
                key={point.key}
                fillOpacity={point.partial ? PARTIAL_OPACITY : 1}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>

      {/* Squares, like the bars they name. */}
      <ul
        className="flex flex-wrap justify-center gap-x-4 gap-y-1.5"
        aria-label="Leyenda"
      >
        <LegendItem color={PRIOR} name={String(priorYear)} />
        <LegendItem color={CURRENT} name={String(year)} />
        {hasPartial && (
          <LegendItem
            color={CURRENT}
            opacity={PARTIAL_OPACITY}
            name="Más claro: mes en curso"
            muted
          />
        )}
      </ul>
    </div>
  )
}

function Swatch({ color, opacity = 1 }: { color: string; opacity?: number }) {
  return (
    <span
      aria-hidden="true"
      className="size-2.5 shrink-0 rounded-sm"
      style={{ background: color, opacity }}
    />
  )
}

function LegendItem({
  color,
  opacity,
  name,
  muted,
}: {
  color: string
  opacity?: number
  name: string
  muted?: boolean
}) {
  return (
    <li
      className={
        muted
          ? "flex items-center gap-1.5 text-muted-foreground"
          : "flex items-center gap-1.5"
      }
    >
      <Swatch color={color} opacity={opacity} />
      {name}
    </li>
  )
}

function MonthTooltip({
  point,
  year,
  priorYear,
}: {
  point: Point
  year: number
  priorYear: number
}) {
  return (
    <div className="grid min-w-56 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div>
        <div className="font-medium first-letter:uppercase">{point.title}</div>
        {point.partial && (
          <div className="text-muted-foreground">
            Mes en curso: {point.partial}
          </div>
        )}
      </div>
      <Row
        swatch={<Swatch color={CURRENT} />}
        name={String(year)}
        value={
          point.sales === null ? "Sin ventas aún" : formatMoney(point.sales)
        }
      />
      <Row
        swatch={<Swatch color={PRIOR} />}
        name={String(priorYear)}
        value={formatMoney(point.priorSales)}
      />
      {point.partial && (
        <Row
          name={`${priorYear}, mismos días`}
          value={formatMoney(point.priorSalesToDate)}
        />
      )}
      {point.sales !== null && (
        <div className="flex justify-between gap-4 border-t pt-1 font-medium tabular-nums">
          <span>Variación</span>
          <Change ratio={changeRatio(point.sales, point.priorSalesToDate)} />
        </div>
      )}
    </div>
  )
}

function Row({
  swatch,
  name,
  value,
}: {
  swatch?: React.ReactNode
  name: string
  value: string
}) {
  return (
    <div className="flex items-center gap-2 tabular-nums">
      {swatch ?? <span className="w-2.5" />}
      <span className="flex-1 text-muted-foreground">{name}</span>
      <span>{value}</span>
    </div>
  )
}
