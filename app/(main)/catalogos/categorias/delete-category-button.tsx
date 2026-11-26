"use client"

import { useAction } from "next-safe-action/hooks"
import { useRouter } from "next/navigation"
import { Trash2Icon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import type { Category } from "@/data/categories"

import { deleteCategoryAction } from "./actions"

/**
 * Deletes after a confirmation. Disabled while products use the category;
 * the server refuses that case too, so the rule doesn't depend on this UI.
 */
export function DeleteCategoryButton({ category }: { category: Category }) {
  const router = useRouter()
  const { execute, isPending } = useAction(
    deleteCategoryAction.bind(null, category.code),
    {
      onSuccess: () => {
        toast.add({
          type: "success",
          title: "Categoría eliminada",
          description: `${category.name} (${category.code}).`,
        })
        router.push("/catalogos/categorias")
      },
      onError: ({ error }) => {
        toast.add({
          type: "error",
          title: "No se pudo eliminar la categoría",
          description: error.serverError ?? "Inténtalo de nuevo.",
        })
      },
    }
  )

  const inUse = category.productCount > 0

  return (
    <div className="flex flex-col items-start gap-2">
      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button variant="destructive" disabled={inUse || isPending}>
              {isPending ? (
                <Spinner data-icon="inline-start" aria-hidden="true" />
              ) : (
                <Trash2Icon data-icon="inline-start" />
              )}
              Eliminar categoría
            </Button>
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Eliminar &ldquo;{category.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              La categoría se elimina del catálogo. No tiene productos, así que
              ningún producto ni reporte cambia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => execute()}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {inUse && (
        <p className="text-xs text-muted-foreground">
          {`No se puede eliminar mientras tenga productos (${category.productCount}). Cámbialos de categoría primero.`}
        </p>
      )}
    </div>
  )
}
