import { z } from "zod"

// Field schemas shared by several forms. Plain module (no "use client"), so
// Server Actions can import it too. Messages are Spanish (user-facing).

export const nameSchema = z
  .string()
  .trim()
  .min(1, { error: "Ingresa tu nombre." })
  .max(100, { error: "Usa como máximo 100 caracteres." })

// Required check first, then the format check, so an empty field says
// "Ingresa…" rather than "no válido". 254 is the longest valid address
// (RFC 5321); the cap also bounds what the server will accept and parse.
export const emailSchema = z
  .string()
  .trim()
  .min(1, { error: "Ingresa tu correo electrónico." })
  .max(254, { error: "Usa como máximo 254 caracteres." })
  .pipe(z.email({ error: "Ingresa un correo electrónico válido." }))

// Length rules only, no required character classes (NIST SP 800-63B favors
// length over composition). 8–128 matches Better Auth's defaults; keep these
// in sync with whatever the auth library enforces on the server.
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

// For choosing a password (sign-up, reset). Not trimmed: spaces are valid
// password characters. Signing in only checks presence (see login/schema.ts).
export const newPasswordSchema = z
  .string()
  .min(1, { error: "Ingresa una contraseña." })
  .min(PASSWORD_MIN, { error: `Usa al menos ${PASSWORD_MIN} caracteres.` })
  .max(PASSWORD_MAX, { error: `Usa como máximo ${PASSWORD_MAX} caracteres.` })

export const confirmPasswordSchema = z
  .string()
  .min(1, { error: "Confirma tu contraseña." })

// Cross-field check for an object with `password` + `confirmPassword`:
//   z.object({ … }).refine(passwordsMatch, passwordsMatchError)
// Reported on confirmPassword so it shows under that input, and skipped while
// confirmPassword is empty (its own "Confirma…" error covers that case).
export function passwordsMatch(data: {
  password: string
  confirmPassword: string
}) {
  return !data.confirmPassword || data.password === data.confirmPassword
}

export const passwordsMatchError = {
  error: "Las contraseñas no coinciden.",
  path: ["confirmPassword"],
}
