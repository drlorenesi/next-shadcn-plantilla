import type { Metadata } from "next"
import Link from "next/link"

import { CrashButton } from "./crash-button"

// Test route for app/(main)/error.tsx. Not in lib/nav.ts: /bloques links to
// it from its "Páginas de error" demo.
export const metadata: Metadata = { title: "Prueba de error" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Prueba de error</h1>
      <p className="text-sm text-muted-foreground">
        Presiona el botón para provocar un error a propósito y ver la página de
        error. El encabezado y el menú se quedan; “Reintentar” vuelve a cargar
        esta parte de la página. Más casos en{" "}
        <Link href="/bloques" className="underline underline-offset-4">
          Bloques
        </Link>
        .
      </p>
      <div>
        <CrashButton />
      </div>
    </div>
  )
}
