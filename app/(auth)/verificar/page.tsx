import type { Metadata } from "next"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { CODE_LENGTH } from "./schema"
import { VerifyForm } from "./verify-form"

export const metadata: Metadata = {
  title: "Verificar código",
}

// Where the user lands after an email code or a two-factor challenge is
// sent. A project passes along what the auth library needs (the email, or
// the pending two-factor session it keeps in a cookie).
export default function Page() {
  return (
    <Card size="lg">
      <CardHeader>
        <CardTitle>Verifica tu correo</CardTitle>
        <CardDescription>
          Escribe el código de {CODE_LENGTH} dígitos que te enviamos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <VerifyForm />
      </CardContent>
    </Card>
  )
}
