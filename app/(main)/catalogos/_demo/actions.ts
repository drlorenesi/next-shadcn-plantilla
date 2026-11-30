"use server"

import { revalidatePath } from "next/cache"

import { resetTables } from "@/data/store"
import { actionClient } from "@/lib/safe-action"

// Demo only: puts this visitor's catalog back to the seed data. It touches
// nothing but their own cookie (data/store.ts), so it can't affect anyone
// else. A real project deletes this folder with the demo.
export const resetDemoAction = actionClient.action(async () => {
  await resetTables()
  revalidatePath("/catalogos", "layout")
  revalidatePath("/reportes", "layout")
})
