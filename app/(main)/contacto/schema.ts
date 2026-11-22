import { z } from "zod"

import { emailSchema, nameSchema } from "@/lib/validation"

// Shared by contact-form.tsx (instant feedback) and actions.ts (the server
// re-validates every submission).
export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  message: z
    .string()
    .trim()
    .min(10, { error: "Escribe al menos 10 caracteres." })
    .max(2000, { error: "Usa como máximo 2000 caracteres." }),
})

export type ContactValues = z.infer<typeof contactSchema>
