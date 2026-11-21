import type { Metadata } from "next"

import { CrashButton } from "./crash-button"

// Test route for app/error.tsx. Intentionally not listed in lib/nav.ts.
export const metadata: Metadata = { title: "Prueba de error" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Prueba de error</h1>
      <p className="text-sm text-muted-foreground">
        Presiona el botón para provocar un error y ver la página de error. Usa
        “Reintentar” para volver aquí.
      </p>
      <div>
        <CrashButton />
      </div>
    </div>
  )
}
