"use client"

import { Label, PolarAngleAxis, RadialBar, RadialBarChart } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { formatMoney, formatPercent } from "@/lib/format"

const ACTUAL = "var(--chart-1)"
const EXPECTED = "var(--chart-other)"

const config = {
  actual: { label: "Logrado", color: ACTUAL },
  expected: { label: "Esperado a hoy", color: EXPECTED },
} satisfies ChartConfig

/**
 * Progress toward the period's goal at a glance: the outer ring is what's
 * been sold, the inner one where the goal's curve says you should be by
 * today, both on the same 0–100 % of the goal. The gap between them is the
 * story; the area chart beside it shows how it got there.
 */
export function GoalRadial({
  sales,
  goalToDate,
  goal,
}: {
  sales: number
  goalToDate: number
  goal: number
}) {
  if (!goal) return null
  const actual = sales / goal
  const expected = goalToDate / goal
  // Rings stop at a full turn; the text says if the goal was passed.
  const data = [
    {
      key: "expected",
      value: Math.min(expected, 1),
      fill: "var(--color-expected)",
    },
    { key: "actual", value: Math.min(actual, 1), fill: "var(--color-actual)" },
  ]

  return (
    <div className="flex flex-col items-center gap-3">
      <ChartContainer config={config} className="aspect-square w-full max-w-52">
        <RadialBarChart
          data={data}
          startAngle={90}
          endAngle={-270}
          innerRadius="62%"
          outerRadius="100%"
          barSize={12}
        >
          <PolarAngleAxis type="number" domain={[0, 1]} tick={false} />
          <RadialBar
            dataKey="value"
            background={{ fill: "var(--muted)" }}
            cornerRadius={6}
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
                      y={(cy ?? 0) - 6}
                      className="fill-foreground text-2xl font-semibold"
                    >
                      {formatPercent(actual)}
                    </tspan>
                    <tspan
                      x={cx}
                      y={(cy ?? 0) + 16}
                      className="fill-muted-foreground"
                    >
                      de la meta del periodo
                    </tspan>
                  </text>
                )
              }}
            />
          </RadialBar>
        </RadialBarChart>
      </ChartContainer>
      <ul className="flex w-full max-w-60 flex-col gap-1" aria-label="Leyenda">
        <RadialLegend
          color={ACTUAL}
          name="Logrado"
          ratio={actual}
          amount={sales}
        />
        <RadialLegend
          color={EXPECTED}
          name="Esperado a hoy"
          ratio={expected}
          amount={goalToDate}
        />
      </ul>
    </div>
  )
}

function RadialLegend({
  color,
  name,
  ratio,
  amount,
}: {
  color: string
  name: string
  ratio: number
  amount: number
}) {
  return (
    <li
      className="flex items-center gap-2 tabular-nums"
      title={formatMoney(amount)}
    >
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-sm"
        style={{ background: color }}
      />
      <span className="flex-1 text-muted-foreground">{name}</span>
      <span className="font-medium">{formatPercent(ratio)}</span>
    </li>
  )
}
