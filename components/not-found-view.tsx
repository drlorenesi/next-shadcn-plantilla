import Link from "next/link"

import { BackButton } from "@/components/back-button"
import { buttonVariants } from "@/components/ui/button"

// Shared UI for every not-found file. Each caller says what's missing (an
// address, a record) and where to go next, so the page tells the visitor
// something they didn't know. It brings no frame: each caller decides
// whether the site shell is already around it.
export function NotFoundView({
  title,
  description,
  actions,
}: {
  title: string
  description: React.ReactNode
  /** Defaults to Regresar + Volver al inicio. */
  actions?: React.ReactNode
}) {
  return (
    // flex-1 fills the parent flex column (<main> in SiteShell), so the
    // content is centered in the space between header and footer.
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="font-mono text-8xl font-semibold tracking-tighter text-muted-foreground">
        404
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="max-w-md text-sm text-balance text-muted-foreground">
        {description}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {actions ?? (
          <>
            <BackButton />
            <Link href="/" className={buttonVariants()}>
              Volver al inicio
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

/** The missing value inside a description: a path or a record's code. */
export function NotFoundValue({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-muted px-1 py-0.5 font-mono break-all text-foreground">
      {children}
    </code>
  )
}

/** A URL param as typed: decoded, or as-is when it isn't valid encoding. */
export function decodeParam(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
