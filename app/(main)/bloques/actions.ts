"use server"

import { returnValidationErrors } from "next-safe-action"

import { getProduct } from "@/data/products"
import { actionClient } from "@/lib/safe-action"
import { sniffImageType } from "@/lib/uploads"

import { orderSchema, photosSchema } from "./schema"

export const submitDemoOrder = actionClient
  .inputSchema(orderSchema)
  .action(async ({ parsedInput }) => {
    // The picker only lists active products, but the browser can send any
    // code: check it again here.
    const product = await getProduct(parsedInput.product)
    if (!product || product.status !== "active") {
      returnValidationErrors(orderSchema, {
        product: { _errors: ["Elige un producto activo."] },
      })
    }

    // Demo only: nothing is saved.
    return { ok: true }
  })

export const uploadDemoPhotos = actionClient
  .inputSchema(photosSchema)
  .action(async ({ parsedInput: { photos } }) => {
    // The schema trusted each file's declared type; check the content too.
    for (const photo of photos) {
      if (!(await sniffImageType(photo))) {
        returnValidationErrors(photosSchema, {
          photos: { _errors: [`${photo.name} no es una imagen válida.`] },
        })
      }
    }

    // Demo only: nothing is stored. A project writes each file to its
    // storage here (S3, R2, Vercel Blob, a database…) under a name it
    // generates, never the user's file name, and saves the resulting URL.
    return {
      count: photos.length,
      bytes: photos.reduce((sum, photo) => sum + photo.size, 0),
    }
  })
