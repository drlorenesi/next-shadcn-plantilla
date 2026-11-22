import { z } from "zod"

import {
  confirmPasswordSchema,
  emailSchema,
  nameSchema,
  newPasswordSchema,
  passwordsMatch,
  passwordsMatchError,
} from "@/lib/validation"

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: newPasswordSchema,
    confirmPassword: confirmPasswordSchema,
  })
  .refine(passwordsMatch, passwordsMatchError)

export type RegisterValues = z.infer<typeof registerSchema>
