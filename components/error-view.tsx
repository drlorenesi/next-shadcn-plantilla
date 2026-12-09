"use client"

import { useEffect } from "react"
import Link from "next/link"

import { Button, buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/lib/site"

// Shared UI for the route groups' error.tsx boundaries.
export function ErrorView({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    // Same layout as not-found-view.tsx: flex-1 fills the parent flex column,
    // so the content is centered in the space left.
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      {/* Client components can't export `metadata`; React 19 hoists this. */}
      <title>{`Error · ${siteConfig.name}`}</title>
      <p className="font-mono text-8xl font-semibold tracking-tighter text-muted-foreground">
        Error
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">Algo salió mal</h1>
      <p className="text-sm text-muted-foreground">
        Ocurrió un error inesperado al cargar esta página.
      </p>
      <div className="flex gap-2">
        {/* retry() re-fetches and re-renders the segment. */}
        <Button onClick={() => retry()}>Reintentar</Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
