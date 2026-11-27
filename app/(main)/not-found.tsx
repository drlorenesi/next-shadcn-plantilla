import { NotFoundView } from "@/components/not-found-view"

// notFound() from any page in (main), e.g. an unknown product code. It
// renders inside app/(main)/layout.tsx, which already draws the site shell;
// the root app/not-found.tsx would draw a second one.
export default function NotFound() {
  return <NotFoundView />
}
