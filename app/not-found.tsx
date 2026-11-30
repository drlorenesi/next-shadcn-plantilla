import type { Metadata } from "next"

import { CurrentPath } from "@/components/current-path"
import { NotFoundValue, NotFoundView } from "@/components/not-found-view"
import { SiteShell } from "@/components/site-shell"

export const metadata: Metadata = {
  title: "Página no encontrada",
}

// Unmatched URLs. They render with only the root layout around them, so this
// brings the site shell itself. notFound() inside the site is handled by
// app/(main)/not-found.tsx (or a closer not-found.tsx) instead, which is
// already inside the shell.
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundView
        title="Esta dirección no existe"
        description={
          <>
            No hay ninguna página en{" "}
            <NotFoundValue>
              <CurrentPath />
            </NotFoundValue>
            . Revisa que esté bien escrita, o usa el menú para encontrar lo que
            buscas.
          </>
        }
      />
    </SiteShell>
  )
}
