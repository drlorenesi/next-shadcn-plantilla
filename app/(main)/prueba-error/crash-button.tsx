"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"

/**
 * Throws during render after a click, so `app/(main)/error.tsx` catches it.
 * (Errors thrown inside event handlers skip error boundaries, hence the
 * state flag.) `retry()` remounts this component with fresh state, so the
 * page recovers.
 */
export function CrashButton() {
  const [crashed, setCrashed] = useState(false)

  if (crashed) {
    throw new Error("Error de prueba provocado desde /prueba-error")
  }

  return (
    <Button variant="destructive" onClick={() => setCrashed(true)}>
      Provocar error
    </Button>
  )
}
