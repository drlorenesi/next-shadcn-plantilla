import type { Metadata } from "next"

export const metadata: Metadata = { title: "Blocks" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">Blocks</h1>
      <p className="text-sm text-muted-foreground">Short page: the footer should sit at the bottom of the viewport.</p>
    </div>
  )
}
