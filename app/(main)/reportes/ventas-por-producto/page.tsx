import type { Metadata } from "next"

import { ReportPage } from "@/components/report-page"

import { ProductResults } from "./results"

export const metadata: Metadata = { title: "Ventas por producto" }

export default async function Page(
  props: PageProps<"/reportes/ventas-por-producto">
) {
  return (
    <ReportPage
      title="Ventas por producto"
      description="Unidades, costo, venta y utilidad de cada producto en el periodo."
      searchParams={await props.searchParams}
    >
      {(range) => <ProductResults range={range} />}
    </ReportPage>
  )
}
