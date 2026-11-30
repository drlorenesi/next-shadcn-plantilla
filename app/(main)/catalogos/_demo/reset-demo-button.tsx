"use client"

import { useAction } from "next-safe-action/hooks"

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

import { resetDemoAction } from "./actions"

export function ResetDemoButton() {
  const { execute, isPending } = useAction(resetDemoAction, {
    onSuccess: () =>
      toast.add({
        type: "success",
        title: "Datos restablecidos",
        description: "El catálogo volvió a los datos de ejemplo.",
      }),
    onError: ({ error }) =>
      toast.add({
        type: "error",
        title: "No se pudieron restablecer los datos",
        description: error.serverError ?? "Inténtalo de nuevo.",
      }),
  })

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button size="xs" variant="outline" disabled={isPending} />}
      >
        {isPending && <Spinner aria-hidden data-icon="inline-start" />}
        Restablecer datos
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Restablecer los datos de ejemplo?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se descartan los productos y categorías que creaste, editaste o
            eliminaste en este navegador. Los reportes también vuelven a los
            datos originales.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => execute()}>
            Restablecer
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
