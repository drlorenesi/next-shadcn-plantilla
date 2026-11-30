"use client"

import { usePathname } from "next/navigation"

/**
 * The address the visitor typed, for the not-found page. A not-found file
 * gets no props, so it reads the path on the client.
 */
export function CurrentPath() {
  return <>{usePathname()}</>
}
