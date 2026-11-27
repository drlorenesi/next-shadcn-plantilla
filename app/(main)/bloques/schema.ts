import { z } from "zod"

import { formatBytes } from "@/lib/format"
import { IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/uploads"

// The gallery's demo form: one field per selection control (Combobox,
// RadioGroup, Checkbox), validated in the browser and again by actions.ts.

export const DELIVERY_OPTIONS = [
  {
    value: "pickup",
    label: "Recoger en sucursal",
    description: "Listo en 2 horas, sin costo.",
  },
  {
    value: "delivery",
    label: "Envío a domicilio",
    description: "De 1 a 3 días hábiles, Q 35.",
  },
  {
    value: "express",
    label: "Envío exprés",
    description: "El mismo día en la capital, Q 75.",
  },
] as const

const DELIVERY_VALUES = ["pickup", "delivery", "express"] as const

export const orderSchema = z.object({
  product: z
    .string()
    .min(1, { error: "Elige un producto." })
    .max(20, { error: "Elige un producto." }),
  delivery: z.enum(DELIVERY_VALUES, { error: "Elige cómo se entrega." }),
  notify: z.boolean(),
})

export type OrderValues = z.infer<typeof orderSchema>

// The upload demo: up to 4 images, checked by type and total size here, and
// by content in actions.ts.

export const MAX_PHOTOS = 4

export const photosSchema = z.object({
  photos: z
    .array(z.file({ error: "Elige una foto." }))
    .min(1, { error: "Elige al menos una foto." })
    .max(MAX_PHOTOS, { error: `Elige como máximo ${MAX_PHOTOS} fotos.` })
    .superRefine((files, ctx) => {
      // One message for the whole list, naming the file, so it shows under
      // the field (per-item errors would need their own slots in the UI).
      const wrongType = files.find(
        (file) => !(IMAGE_TYPES as readonly string[]).includes(file.type)
      )
      if (wrongType) {
        ctx.addIssue({
          code: "custom",
          message: `${wrongType.name}: usa una imagen JPG, PNG o WebP.`,
        })
        return
      }
      const total = files.reduce((sum, file) => sum + file.size, 0)
      if (total > MAX_UPLOAD_BYTES) {
        ctx.addIssue({
          code: "custom",
          message: `Las fotos suman ${formatBytes(total)}; el máximo es ${formatBytes(MAX_UPLOAD_BYTES)}.`,
        })
      }
    }),
})

export type PhotosValues = z.infer<typeof photosSchema>
