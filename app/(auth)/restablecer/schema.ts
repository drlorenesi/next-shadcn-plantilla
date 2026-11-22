import { z } from "zod"

import {
  confirmPasswordSchema,
  newPasswordSchema,
  passwordsMatch,
  passwordsMatchError,
} from "@/lib/validation"

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: confirmPasswordSchema,
  })
  .refine(passwordsMatch, passwordsMatchError)

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
