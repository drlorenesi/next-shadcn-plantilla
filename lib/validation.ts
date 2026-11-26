import { z } from "zod"

import {
  MIN_DATE,
  endOfYearISO,
  formatDisplayDate,
  isISODate,
  todayISO,
} from "@/lib/dates"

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

// A calendar date as "YYYY-MM-DD" (see lib/dates.ts). The date field turns
// typed DD/MM/YYYY into this form, and keeps unparseable text as is so the
// format error below can show. Checks run in order and stop at the first
// failure: required → real date → not before 2000 → not after this year.
function dateSchema(requiredError: string) {
  return z
    .string()
    .trim()
    .min(1, { error: requiredError })
    .pipe(
      z
        .string()
        .refine(isISODate, {
          error: "Ingresa una fecha válida (DD/MM/AAAA).",
          abort: true,
        })
        .refine((value) => value >= MIN_DATE, {
          error: `La fecha no puede ser anterior al ${formatDisplayDate(MIN_DATE)}.`,
          abort: true,
        })
        // The upper bound moves with the calendar, so it's read on each check.
        .refine((value) => value <= endOfYearISO(todayISO()), {
          error: () =>
            `La fecha no puede ser posterior al ${formatDisplayDate(endOfYearISO(todayISO()))}.`,
        })
    )
}

// Report filters. Field names are the URL's search params (Spanish, since
// people see them): /reportes/…?inicio=2026-11-01&fin=2026-11-22.
// Runs in the form for instant feedback and again on the server when the
// page reads the URL.
export const dateRangeSchema = z
  .object({
    inicio: dateSchema("Ingresa la fecha de inicio."),
    fin: dateSchema("Ingresa la fecha de fin."),
  })
  // ISO strings compare correctly as text. Reported under "fin".
  .refine((range) => range.inicio <= range.fin, {
    error: "La fecha de fin no puede ser anterior a la de inicio.",
    path: ["fin"],
  })

export type DateRange = z.infer<typeof dateRangeSchema>

// A required, trimmed text field of a data-entry form (catalogs).
export function requiredText(requiredError: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, { error: requiredError })
    .max(max, { error: `Usa como máximo ${max} caracteres.` })
}

// A percentage as typed ("25" or "12.5"; empty allowed, so a form can make it
// required only in some cases). It stays text in the schema: the RHF adapter
// sends the resolver's output to the action, which parses it again, so a
// string → number transform would fail on the server. The action converts it
// (Number(text) / 100).
export const percentTextSchema = z
  .string()
  .trim()
  .regex(/^(\d{1,3}(\.\d)?)?$/, {
    error: "Ingresa un porcentaje, con hasta 1 decimal (ej. 12.5).",
  })
