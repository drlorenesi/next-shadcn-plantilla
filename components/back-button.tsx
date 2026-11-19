"use client"

import { useRouter } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * Goes back one step in the browser history. When there is nothing to go
 * back to (the page was opened directly or in a new tab), goes to `fallback`.
 */
export function BackButton({
  fallback = "/",
  variant = "outline",
}: {
  fallback?: string
  variant?: React.ComponentProps<typeof Button>["variant"]
}) {
  const router = useRouter()

  function goBack() {
    if (window.history.length > 1) router.back()
    else router.push(fallback)
  }

  return (
    <Button variant={variant} onClick={goBack}>
      <ArrowLeftIcon data-icon="inline-start" />
      Regresar
    </Button>
  )
}
