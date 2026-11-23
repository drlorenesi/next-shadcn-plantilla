"use client"

import * as React from "react"
import { Label, Pie, PieChart } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatMoney, formatMoneyCompact, formatPercent } from "@/lib/format"
import type { ChannelSalesRow } from "@/lib/reports/types"

/** Slices beyond this many fold into "Otros" (the palette has 8 colors). */
const MAX_SLICES = 7

type Slice = {
  key: string
  name: string
  value: number
  share: number
  fill: string
}

// Largest first; the long tail (often fractions of a percent, unreadable as
// slivers) becomes one "Otros" slice. The table below still lists every
// channel.
function toSlices(rows: ChannelSalesRow[]) {
  const positive = rows
    .filter((row) => row.net > 0)
    .sort((a, b) => b.net - a.net)
  const total = positive.reduce((sum, row) => sum + row.net, 0)
  const fold = positive.length > MAX_SLICES + 1
  const shown = fold ? positive.slice(0, MAX_SLICES) : positive
  const rest = fold ? positive.slice(MAX_SLICES) : []

  const entries = shown.map((row) => ({ name: row.channel, value: row.net }))
  if (rest.length) {
    entries.push({
      name: `Otros (${rest.length})`,
      value: rest.reduce((sum, row) => sum + row.net, 0),
    })
  }

  const slices: Slice[] = entries.map((entry, i) => ({
    key: `s${i + 1}`,
    ...entry,
    share: total ? entry.value / total : 0,
    fill: `var(--color-s${i + 1})`,
  }))
  const config = Object.fromEntries(
    slices.map((slice, i) => [
      slice.key,
      { label: slice.name, color: `var(--chart-${i + 1})` },
    ])
  ) satisfies ChartConfig

  return { slices, config, total }
}

export function ChannelChart({ rows }: { rows: ChannelSalesRow[] }) {
  const { slices, config, total } = React.useMemo(() => toSlices(rows), [rows])

  if (!slices.length) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No hubo ventas en este periodo.
      </p>
    )
  }

  return (
    <div className="grid items-center gap-6 md:grid-cols-[minmax(0,18rem)_minmax(0,28rem)]">
      <ChartContainer
        config={config}
        className="mx-auto aspect-square w-full max-w-72"
      >
        <PieChart accessibilityLayer>
          <ChartTooltip
            cursor={false}
            content={({ active, payload }) => {
              const slice = payload?.[0]?.payload as Slice | undefined
              if (!active || !slice) return null
              return <SliceTooltip slice={slice} />
            }}
          />
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="92%"
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox)) return null
                const { cx, cy } = viewBox
                return (
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    <tspan
                      x={cx}
                      y={cy}
                      className="fill-foreground text-lg font-semibold"
                    >
                      {formatMoneyCompact(total)}
                    </tspan>
                    <tspan
                      x={cx}
                      y={(cy ?? 0) + 20}
                      className="fill-muted-foreground"
                    >
                      Total neto
                    </tspan>
                  </text>
                )
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      {/* Legend with the numbers, so identity and values never rely on
          color alone (and work on touch screens, where there's no hover). */}
      <ul className="flex flex-col divide-y" aria-label="Leyenda">
        {slices.map((slice) => (
          <li
            key={slice.key}
            className="flex items-center gap-2 py-1.5 tabular-nums"
          >
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-sm"
              style={{ background: `var(--chart-${slice.key.slice(1)})` }}
            />
            <span className="min-w-0 flex-1 truncate">{slice.name}</span>
            <span className="text-muted-foreground">
              {formatPercent(slice.share)}
            </span>
            <span className="w-28 text-right font-medium">
              {formatMoney(slice.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SliceTooltip({ slice }: { slice: Slice }) {
  return (
    <div className="grid min-w-40 gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs shadow-xl ring-1 ring-foreground/10">
      <div className="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-sm"
          style={{ background: slice.fill }}
        />
        {slice.name}
      </div>
      <div className="flex justify-between gap-4 tabular-nums">
        <span className="text-muted-foreground">
          {formatPercent(slice.share)}
        </span>
        <span className="font-medium">{formatMoney(slice.value)}</span>
      </div>
    </div>
  )
}
