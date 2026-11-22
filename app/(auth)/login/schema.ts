import { z } from "zod"

import { emailSchema } from "@/lib/validation"

// Kept out of login-form.tsx ("use client") so server code could import it.
export const loginSchema = z.object({
  email: emailSchema,
  // Only presence: password rules belong to sign-up, and enforcing them here
  // would lock out accounts created before a rule changed.
  password: z.string().min(1, { error: "Ingresa tu contraseña." }),
})

export type LoginValues = z.infer<typeof loginSchema>
