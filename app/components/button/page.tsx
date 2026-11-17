import type { Metadata } from "next"

import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Button" }

export default function Page() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Button</h1>
      <p className="text-sm text-muted-foreground">
        Clickable actions in several variants.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button>Default</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
      </div>
    </div>
  )
}
