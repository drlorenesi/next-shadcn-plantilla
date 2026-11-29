"use client"

import * as React from "react"
import { Trash2Icon } from "lucide-react"

import { FormRow } from "@/components/form-row"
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
import { FieldDescription, FieldError, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

/** A button that shows its pending state for a moment, like a real submit. */
export function PendingButtonDemo() {
  const [pending, setPending] = React.useState(false)
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => {
        setPending(true)
        setTimeout(() => setPending(false), 1500)
      }}
    >
      {pending && <Spinner aria-hidden data-icon="inline-start" />}
      {pending ? "Guardando…" : "Guardar"}
    </Button>
  )
}

export function ConfirmDemo() {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="destructive" className="self-start" />}
      >
        <Trash2Icon data-icon="inline-start" />
        Eliminar categoría
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar &ldquo;Laptops&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            La categoría se elimina del catálogo. Esta acción no se puede
            deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              toast.add({
                type: "success",
                title: "Categoría eliminada",
                description: "Es un ejemplo: no se eliminó nada.",
              })
            }
          >
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const UNITS = [
  { value: "unit", label: "Unidad" },
  { value: "box", label: "Caja" },
  { value: "pack", label: "Paquete" },
]

/**
 * FormRow with each kind of field, outside a form: the layout only. See
 * /contacto for the wiring (Controller, validation, Server Action).
 */
export function FieldsDemo() {
  return (
    <FieldGroup>
      <FormRow label="Descripción" htmlFor="demo-description">
        <Input id="demo-description" defaultValue="Mouse inalámbrico Brío" />
      </FormRow>
      <FormRow label="No. de parte" htmlFor="demo-part" invalid>
        <Input
          id="demo-part"
          defaultValue="BR 220"
          aria-invalid
          aria-describedby="demo-part-error"
        />
        <FieldError id="demo-part-error">
          Usa solo letras, números y guiones.
        </FieldError>
      </FormRow>
      <FormRow label="Unidad" htmlFor="demo-unit">
        <Select items={UNITS} defaultValue="unit">
          <SelectTrigger id="demo-unit" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {UNITS.map((unit) => (
              <SelectItem key={unit.value} value={unit.value}>
                {unit.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormRow>
      <FormRow label="Notas" htmlFor="demo-notes">
        <Textarea id="demo-notes" aria-describedby="demo-notes-hint" />
        <FieldDescription id="demo-notes-hint">
          Visibles solo para el equipo de compras.
        </FieldDescription>
      </FormRow>
    </FieldGroup>
  )
}
