import type { Metadata } from "next"
import Link from "next/link"

import { BackButton } from "@/components/back-button"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Página no encontrada",
}

export default function NotFound() {
  return (
    // flex-1 fills <main> (itself flex-1 between header and footer), so the
    // content is centered in the space left between them.
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="font-mono text-8xl font-semibold tracking-tighter text-muted-foreground">
        404
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Página no encontrada
      </h1>
      <p className="text-sm text-muted-foreground">
        La página que buscas no existe o fue movida.
      </p>
      <div className="flex gap-2">
        <BackButton />
        <Link href="/" className={buttonVariants()}>
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
