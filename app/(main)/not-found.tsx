import { NotFoundView } from "@/components/not-found-view"

// notFound() from a page in (main) that has no not-found.tsx of its own. It
// renders inside app/(main)/layout.tsx, which already draws the site shell;
// the root app/not-found.tsx would draw a second one. Record pages
// ([codigo]) have their own, which name the missing code.
export default function NotFound() {
  return (
    <NotFoundView
      title="No encontramos lo que buscas"
      description="Lo que intentas abrir no existe o fue eliminado."
    />
  )
}
