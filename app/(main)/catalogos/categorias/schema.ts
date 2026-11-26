import { z } from "zod"

import { MAX_MARGIN, ratioToPercentText } from "@/lib/pricing"
import { percentTextSchema, requiredText } from "@/lib/validation"

// Shared by category-form.tsx (instant feedback) and actions.ts (the server
// re-validates every submission). Creating and editing use the same schema;
// when editing, the code is shown read-only and the action uses the bound
// code from the URL, never the submitted one.

/** A category code: its key. Short and uppercase, like the product prefixes. */
export const categoryCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, { error: "Ingresa el código." })
  .regex(/^[A-Z0-9]{2,6}$/, {
    error: "Usa de 2 a 6 letras o números, sin espacios (ej. LAP).",
  })

export const categorySchema = z.object({
  code: categoryCodeSchema,
  name: requiredText("Ingresa el nombre.", 60),
  targetMargin: percentTextSchema
    .min(1, { error: "Ingresa el margen meta." })
    .refine((value) => Number(value) / 100 < MAX_MARGIN, {
      error: `El margen debe ser menor que ${ratioToPercentText(MAX_MARGIN)} %.`,
    }),
})

export type CategoryValues = z.infer<typeof categorySchema>
