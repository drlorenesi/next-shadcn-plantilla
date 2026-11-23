import * as React from "react"

/**
 * Whether a CSS media query matches, kept in sync as the viewport changes.
 * Renders as `false` on the server and during hydration, so use it for
 * details that may change after load (e.g. chart sizing), not for whole
 * layouts: those belong in CSS breakpoints.
 */
export function useMediaQuery(query: string) {
  return React.useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}
