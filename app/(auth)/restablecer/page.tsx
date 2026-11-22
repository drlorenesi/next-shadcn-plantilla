import type { Metadata } from "next"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { ResetPasswordForm } from "./reset-password-form"

export const metadata: Metadata = {
  title: "Restablecer contraseña",
}

export default function Page() {
  return (
    <Card size="lg">
      <CardHeader>
        <CardTitle>Restablecer contraseña</CardTitle>
        <CardDescription>
          Elige una nueva contraseña para tu cuenta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResetPasswordForm />
      </CardContent>
    </Card>
  )
}
