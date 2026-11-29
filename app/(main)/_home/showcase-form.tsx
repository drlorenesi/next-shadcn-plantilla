"use client"

import Link from "next/link"

import { FormRow } from "@/components/form-row"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/toast"

const TYPES = [
  { value: "retail", label: "Consumidor final" },
  { value: "corporate", label: "Corporativo" },
  { value: "wholesale", label: "Mayorista" },
]

/**
 * The controls of a data-entry form, laid out with FormRow. It's a preview,
 * not a form: nothing is submitted (every real form is validated on the
 * server, see /contacto), so there's no <form> and the button only explains.
 */
export function ShowcaseForm() {
  return (
    <FieldGroup>
      <FormRow label="Nombre" htmlFor="showcase-name">
        <Input id="showcase-name" defaultValue="Distribuidora Quetzal" />
      </FormRow>
      <FormRow label="Correo" htmlFor="showcase-email">
        <Input
          id="showcase-email"
          type="email"
          defaultValue="compras@ejemplo.com"
        />
      </FormRow>
      <FormRow label="Tipo" htmlFor="showcase-type">
        <Select items={TYPES} defaultValue="corporate">
          <SelectTrigger id="showcase-type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormRow>
      <FormRow label="Estado">
        <Field orientation="horizontal">
          <Checkbox id="showcase-active" defaultChecked />
          <FieldLabel htmlFor="showcase-active" className="font-normal">
            Activo
          </FieldLabel>
        </Field>
      </FormRow>
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href="/contacto"
          className={buttonVariants({ variant: "outline" })}
        >
          Ver un formulario completo
        </Link>
        <Button
          type="button"
          onClick={() =>
            toast.add({
              title: "Es solo una vista previa",
              description:
                "Este formulario no guarda nada. El de Contacto se valida en el navegador y en el servidor.",
            })
          }
        >
          Guardar
        </Button>
      </div>
    </FieldGroup>
  )
}
