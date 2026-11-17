import type { Metadata } from "next"

export const metadata: Metadata = { title: "Introduction" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">Introduction</h1>
      <p className="text-sm text-muted-foreground">What this playground is and how it&apos;s organized.</p>
    </div>
  )
}
