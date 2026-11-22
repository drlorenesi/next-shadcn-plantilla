import { z } from "zod"

// Kept out of login-form.tsx ("use client") so a server action can import the
// same schema and re-validate on the server.
export const loginSchema = z.object({
  // Required check first, then the format check, so an empty field says
  // "enter your email" rather than "invalid email".
  email: z
    .string()
    .trim()
    .min(1, { error: "Ingresa tu correo electrónico." })
    .pipe(z.email({ error: "Ingresa un correo electrónico válido." })),
  // Only presence: password rules belong to sign-up, and enforcing them here
  // would lock out accounts created before a rule changed.
  password: z.string().min(1, { error: "Ingresa tu contraseña." }),
})

export type LoginValues = z.infer<typeof loginSchema>
