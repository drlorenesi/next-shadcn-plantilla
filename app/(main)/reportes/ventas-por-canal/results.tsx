import { ReportSummary } from "@/components/report-summary"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatMoney, formatPercent } from "@/lib/format"
import { getSalesByChannel } from "@/lib/reports/queries"
import type { DateRange } from "@/lib/validation"

import { ChannelChart } from "./channel-chart"
import { ChannelTable } from "./channel-table"

export async function ChannelResults({ range }: { range: DateRange }) {
  const { rows, generatedAt } = await getSalesByChannel(range)

  const sum = (pick: (row: (typeof rows)[number]) => number) =>
    rows.reduce((total, row) => total + pick(row), 0)
  const sales = sum((row) => row.sales)
  const notes = sum((row) => row.discountNotes + row.returnNotes)
  const net = sum((row) => row.net)
  const activeChannels = rows.filter((row) => row.net > 0).length

  return (
    <>
      <ReportSummary
        range={range}
        generatedAt={generatedAt}
        stats={[
          { label: "Ventas sin IVA", value: formatMoney(sales) },
          {
            label: "Notas de crédito",
            value: formatMoney(notes),
            hint: sales
              ? `${formatPercent(notes / sales)} de las ventas`
              : undefined,
          },
          { label: "Total neto", value: formatMoney(net) },
          {
            label: "Canales con ventas",
            value: `${activeChannels} de ${rows.length}`,
          },
        ]}
      />
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Participación por canal</CardTitle>
          <CardDescription>Total neto sin IVA</CardDescription>
        </CardHeader>
        <CardContent>
          <ChannelChart rows={rows} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Detalle por canal</CardTitle>
          <CardDescription>Montos en quetzales, sin IVA</CardDescription>
        </CardHeader>
        <CardContent>
          <ChannelTable rows={rows} range={range} />
        </CardContent>
      </Card>
    </>
  )
}
