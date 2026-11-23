import type { Metadata } from "next"

import { ReportPage } from "@/components/report-page"

import { ChannelResults } from "./results"

export const metadata: Metadata = { title: "Ventas por canal" }

export default async function Page(
  props: PageProps<"/reportes/ventas-por-canal">
) {
  return (
    <ReportPage
      title="Ventas por canal"
      description="Ventas, notas de crédito y total neto (sin IVA) de cada canal en el periodo."
      searchParams={await props.searchParams}
    >
      {(range) => <ChannelResults range={range} />}
    </ReportPage>
  )
}
