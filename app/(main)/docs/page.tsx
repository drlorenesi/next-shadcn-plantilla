import type { Metadata } from "next"

export const metadata: Metadata = { title: "Introducción" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">Introducción</h1>
      <p className="text-sm text-muted-foreground">
        Qué es esta plantilla y cómo está organizado.
      </p>
    </div>
  )
}
