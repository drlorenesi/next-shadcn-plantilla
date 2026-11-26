import { z } from "zod"

import {
  MAX_MARGIN,
  MAX_MARKUP,
  PRICING_METHODS,
  ROUNDINGS,
  ratioToPercentText,
} from "@/lib/pricing"
import { percentTextSchema, requiredText } from "@/lib/validation"

// Shared by product-form.tsx (instant feedback) and actions.ts (the server
// re-validates every submission). The code and the cost aren't here: the code
// is bound to the action, and the cost isn't editable.

const fields = z.object({
  partNumber: requiredText("Ingresa el número de parte.", 40),
  description: requiredText("Ingresa la descripción.", 200),
  categoryCode: z.string().min(1, { error: "Elige una categoría." }),
  brand: requiredText("Ingresa la marca.", 60),
  pricingMethod: z.enum(PRICING_METHODS, { error: "Elige un método." }),
  /** Percent text; required unless the method is "category". */
  rate: percentTextSchema,
  rounding: z.enum(ROUNDINGS, { error: "Elige un redondeo." }),
})

const pricingFields = fields.pick({ pricingMethod: true, rate: true })
// Run the rate checks even when another field (e.g. the description) fails,
// so every error shows on the first submit.
const whenPricingParses = (payload: { value: unknown }) =>
  pricingFields.safeParse(payload.value).success

export const productSchema = fields
  .refine((data) => data.pricingMethod === "category" || data.rate !== "", {
    error: "Ingresa el porcentaje.",
    path: ["rate"],
    when: whenPricingParses,
  })
  .refine(
    (data) =>
      data.pricingMethod !== "margin" || Number(data.rate) / 100 < MAX_MARGIN,
    {
      error: `El margen debe ser menor que ${ratioToPercentText(MAX_MARGIN)} %.`,
      path: ["rate"],
      when: whenPricingParses,
    }
  )
  .refine(
    (data) =>
      data.pricingMethod !== "markup" || Number(data.rate) / 100 <= MAX_MARKUP,
    {
      error: `El recargo no puede pasar de ${ratioToPercentText(MAX_MARKUP)} %.`,
      path: ["rate"],
      when: whenPricingParses,
    }
  )

export type ProductValues = z.infer<typeof productSchema>

/** A product code as it appears in the URL (e.g. LAP-1001). */
export const productCodeSchema = z.string().regex(/^[A-Z0-9-]{1,20}$/)
