"use server"

import { revalidatePath } from "next/cache"
import { returnServerError, returnValidationErrors } from "next-safe-action"

import {
  createCategory,
  deleteCategory,
  updateCategory,
  type CategoryConflict,
} from "@/data/categories"
import { actionClient } from "@/lib/safe-action"

import { categoryCodeSchema, categorySchema } from "./schema"

// Thin actions: validate, call the data layer, map its conflicts to errors,
// refresh. No SQL here.

/** Expected refusals become field or toast errors (never a thrown error). */
function reportConflict(conflict: CategoryConflict): never {
  switch (conflict) {
    case "code":
      returnValidationErrors(categorySchema, {
        code: { _errors: ["Ya existe una categoría con ese código."] },
      })
    case "name":
      returnValidationErrors(categorySchema, {
        name: { _errors: ["Ya existe una categoría con ese nombre."] },
      })
    case "missing":
      returnServerError("La categoría no existe o fue eliminada.")
    case "in-use":
      returnServerError(
        "No se puede eliminar: todavía tiene productos. Cámbialos de categoría primero."
      )
    case "limit":
      returnServerError(
        "La demostración ya no puede guardar más cambios tuyos. Restablece los datos de ejemplo para seguir probando."
      )
  }
}

// Category names and margins show in the product screens, prices and reports.
function refresh() {
  revalidatePath("/catalogos", "layout")
  revalidatePath("/reportes", "layout")
}

export const createCategoryAction = actionClient
  .inputSchema(categorySchema)
  .action(async ({ parsedInput }) => {
    const conflict = await createCategory({
      code: parsedInput.code,
      name: parsedInput.name,
      targetMargin: Number(parsedInput.targetMargin) / 100,
    })
    if (conflict) reportConflict(conflict)
    refresh()
    return { code: parsedInput.code }
  })

// The code is bound by the form (updateCategoryAction.bind(null, code)); the
// submitted `code` is ignored, so a category's key can't be changed.
export const updateCategoryAction = actionClient
  .bindArgsSchemas([categoryCodeSchema])
  .inputSchema(categorySchema)
  .action(async ({ parsedInput, bindArgsParsedInputs: [code] }) => {
    const conflict = await updateCategory(code, {
      name: parsedInput.name,
      targetMargin: Number(parsedInput.targetMargin) / 100,
    })
    if (conflict) reportConflict(conflict)
    refresh()
    return { code }
  })

export const deleteCategoryAction = actionClient
  .bindArgsSchemas([categoryCodeSchema])
  .action(async ({ bindArgsParsedInputs: [code] }) => {
    const conflict = await deleteCategory(code)
    if (conflict) reportConflict(conflict)
    refresh()
    return { code }
  })
