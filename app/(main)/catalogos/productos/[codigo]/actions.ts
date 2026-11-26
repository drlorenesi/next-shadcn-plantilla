"use server"

import { revalidatePath } from "next/cache"
import { returnServerError, returnValidationErrors } from "next-safe-action"

import { updateProduct } from "@/data/products"
import { actionClient } from "@/lib/safe-action"

import { productCodeSchema, productSchema } from "./schema"

// Thin action: validate, call the data layer, refresh. No SQL here.
// The product code is bound by the form (updateProductAction.bind(null, code)),
// so it isn't a form field, and it's validated on the server like the rest.
export const updateProductAction = actionClient
  .bindArgsSchemas([productCodeSchema])
  .inputSchema(productSchema)
  .action(async ({ parsedInput, bindArgsParsedInputs: [code] }) => {
    const { pricingMethod, rate, rounding, ...details } = parsedInput
    const conflict = await updateProduct(code, {
      ...details,
      pricing: {
        method: pricingMethod,
        rate: pricingMethod === "category" ? null : Number(rate) / 100,
        rounding,
      },
    })
    if (conflict === "missing") {
      returnServerError("El producto no existe o fue eliminado.")
    }
    if (conflict === "category") {
      returnValidationErrors(productSchema, {
        categoryCode: { _errors: ["Esa categoría ya no existe. Elige otra."] },
      })
    }

    // The catalog screens and every report show product details and prices.
    revalidatePath("/catalogos", "layout")
    revalidatePath("/reportes", "layout")
    return { ok: true }
  })
