import { z } from "zod"

import { PRODUCT_STATUSES } from "@/lib/catalog"
import {
  MAX_MARGIN,
  MAX_MARKUP,
  PRICING_METHODS,
  ROUNDINGS,
  ratioToPercentText,
} from "@/lib/pricing"
import { percentTextSchema, requiredText } from "@/lib/validation"

// Shared by product-form.tsx (instant feedback) and actions.ts (the server
// re-validates every submission). Creating and editing use the same schema.
// The code and the cost are typed once, when the product is created; when
// editing they're shown read-only and the action ignores them (it uses the
// bound code, and the cost comes from purchasing).

/** A product code: its key, also used in the URL (e.g. LAP-1001). */
export const productCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, { error: "Ingresa el código." })
  .regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, {
    error: "Usa letras, números y guiones, sin espacios (ej. LAP-1005).",
  })
  .max(20, { error: "Usa como máximo 20 caracteres." })

/**
 * An amount in quetzales as typed: digits with up to two decimals. Text, like
 * percentTextSchema; the action converts it.
 */
const amountTextSchema = z
  .string()
  .trim()
  .min(1, { error: "Ingresa el costo." })
  .regex(/^\d{1,7}(\.\d{1,2})?$/, {
    error: "Ingresa un monto válido, con hasta 2 decimales (ej. 1250.50).",
  })
  .refine((value) => Number(value) > 0, {
    error: "El costo debe ser mayor que 0.",
  })

const fields = z.object({
  code: productCodeSchema,
  unitCost: amountTextSchema,
  partNumber: requiredText("Ingresa el número de parte.", 40),
  description: requiredText("Ingresa la descripción.", 200),
  categoryCode: z.string().min(1, { error: "Elige una categoría." }),
  brand: requiredText("Ingresa la marca.", 60),
  status: z.enum(PRODUCT_STATUSES, { error: "Elige un estado." }),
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
