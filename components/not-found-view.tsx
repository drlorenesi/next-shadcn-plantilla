import Link from "next/link"

import { BackButton } from "@/components/back-button"
import { buttonVariants } from "@/components/ui/button"

// Shared UI for app/not-found.tsx (unmatched URLs) and
// app/(main)/not-found.tsx (notFound() inside the site). It brings no frame:
// each caller decides whether the site shell is already around it.
export function NotFoundView() {
  return (
    // flex-1 fills the parent flex column (<main> in SiteShell), so the
    // content is centered in the space between header and footer.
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
