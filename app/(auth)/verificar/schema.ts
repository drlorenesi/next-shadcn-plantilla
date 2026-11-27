import { z } from "zod"

// Better Auth's email OTP and two-factor plugins send 6 digits by default.
// Keep this in sync with the auth library's setting.
export const CODE_LENGTH = 6

export const verifySchema = z.object({
  code: z
    .string()
    .min(1, { error: "Ingresa el código." })
    .regex(new RegExp(`^\\d{${CODE_LENGTH}}$`), {
      error: `El código tiene ${CODE_LENGTH} dígitos.`,
    }),
})

export type VerifyValues = z.infer<typeof verifySchema>
