"use server"

import { revalidatePath } from "next/cache"
import { returnServerError, returnValidationErrors } from "next-safe-action"

import {
  createProduct,
  updateProduct,
  type ProductConflict,
} from "@/data/products"
import { actionClient } from "@/lib/safe-action"

import { productCodeSchema, productSchema, type ProductValues } from "./schema"

// Thin actions: validate, call the data layer, map its conflicts to errors,
// refresh. No SQL here.

/** The form's pricing fields as the stored rule (percent text → ratio). */
function toDetails(values: ProductValues) {
  const { pricingMethod, rate, rounding, code, unitCost, ...details } = values
  void code
  void unitCost
  return {
    ...details,
    pricing: {
      method: pricingMethod,
      rate: pricingMethod === "category" ? null : Number(rate) / 100,
      rounding,
    },
  }
}

/** Expected refusals become field or toast errors (never a thrown error). */
function reportConflict(conflict: ProductConflict): never {
  switch (conflict) {
    case "code":
      returnValidationErrors(productSchema, {
        code: { _errors: ["Ya existe un producto con ese código."] },
      })
    case "category":
      returnValidationErrors(productSchema, {
        categoryCode: { _errors: ["Esa categoría ya no existe. Elige otra."] },
      })
    case "missing":
      returnServerError("El producto no existe o fue eliminado.")
    case "limit":
      returnServerError(
        "La demostración ya no puede guardar más cambios tuyos. Restablece los datos de ejemplo para seguir probando."
      )
  }
}

// The catalog screens and every report show product details and prices.
function refresh() {
  revalidatePath("/catalogos", "layout")
  revalidatePath("/reportes", "layout")
}

export const createProductAction = actionClient
  .inputSchema(productSchema)
  .action(async ({ parsedInput }) => {
    const conflict = await createProduct({
      ...toDetails(parsedInput),
      code: parsedInput.code,
      unitCost: Number(parsedInput.unitCost),
    })
    if (conflict) reportConflict(conflict)
    refresh()
    return { code: parsedInput.code }
  })

// The code is bound by the form (updateProductAction.bind(null, code)). The
// submitted code and cost are ignored: the key can't change, and the cost
// comes from purchasing.
export const updateProductAction = actionClient
  .bindArgsSchemas([productCodeSchema])
  .inputSchema(productSchema)
  .action(async ({ parsedInput, bindArgsParsedInputs: [code] }) => {
    const conflict = await updateProduct(code, toDetails(parsedInput))
    if (conflict) reportConflict(conflict)
    refresh()
    return { code }
  })
