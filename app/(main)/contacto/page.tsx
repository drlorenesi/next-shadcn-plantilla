import type { Metadata } from "next"

import { siteConfig } from "@/lib/site"

import { ContactForm } from "./contact-form"

export const metadata: Metadata = { title: "Contacto" }

export default function Page() {
  return (
    <div className="flex max-w-lg flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Contacto</h1>
        <p className="text-sm text-muted-foreground">
          ¿Qué te gustaría que agregáramos a {siteConfig.name}? ¿Qué te parece
          hasta ahora, o algo no funciona como esperabas? Cuéntanos: leemos cada
          mensaje.
        </p>
      </div>
      <ContactForm />
    </div>
  )
}
