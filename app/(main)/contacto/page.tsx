import type { Metadata } from "next"

import { ContactForm } from "./contact-form"

export const metadata: Metadata = { title: "Contacto" }

export default function Page() {
  return (
    <div className="flex max-w-lg flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Contacto</h1>
        <p className="text-sm text-muted-foreground">
          Escríbenos y te responderemos lo antes posible.
        </p>
      </div>
      <ContactForm />
    </div>
  )
}
