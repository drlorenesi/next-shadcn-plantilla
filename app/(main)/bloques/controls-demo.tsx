"use client"

import * as React from "react"
import { LayoutGridIcon, TableIcon } from "lucide-react"

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const SETTINGS = [
  {
    id: "low-stock",
    label: "Avisos de existencia baja",
    description: "Un correo cuando un producto baje de su mínimo.",
    defaultChecked: true,
  },
  {
    id: "weekly-summary",
    label: "Resumen semanal",
    description: "Las ventas de la semana, cada lunes.",
    defaultChecked: false,
  },
] as const

/**
 * Switches apply as soon as they change (no save button), so each change
 * gets its own confirmation. A real project calls a Server Action here and
 * reverts the switch if it fails.
 */
export function SettingsDemo() {
  return (
    <FieldGroup>
      {SETTINGS.map((setting) => (
        <Field key={setting.id} orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={setting.id}>{setting.label}</FieldLabel>
            <FieldDescription id={`${setting.id}-hint`}>
              {setting.description}
            </FieldDescription>
          </FieldContent>
          <Switch
            id={setting.id}
            defaultChecked={setting.defaultChecked}
            aria-describedby={`${setting.id}-hint`}
            onCheckedChange={(checked) =>
              toast.add({
                title: checked ? "Activado" : "Desactivado",
                description: setting.label,
              })
            }
          />
        </Field>
      ))}
    </FieldGroup>
  )
}

const DAYS = [
  { value: "1", short: "L", label: "Lunes" },
  { value: "2", short: "M", label: "Martes" },
  { value: "3", short: "M", label: "Miércoles" },
  { value: "4", short: "J", label: "Jueves" },
  { value: "5", short: "V", label: "Viernes" },
  { value: "6", short: "S", label: "Sábado" },
  { value: "0", short: "D", label: "Domingo" },
]

export function ToggleGroupDemo() {
  // One view is always selected: ignore the change that would leave none.
  const [view, setView] = React.useState("table")
  const [days, setDays] = React.useState(["1", "2", "3", "4", "5"])

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        variant="outline"
        spacing={0}
        value={[view]}
        onValueChange={(value) => value[0] && setView(value[0])}
        aria-label="Vista"
      >
        <ToggleGroupItem value="table">
          <TableIcon data-icon="inline-start" />
          Tabla
        </ToggleGroupItem>
        <ToggleGroupItem value="cards">
          <LayoutGridIcon data-icon="inline-start" />
          Tarjetas
        </ToggleGroupItem>
      </ToggleGroup>
      <FieldSet>
        <FieldLegend variant="label">Días de entrega</FieldLegend>
        <ToggleGroup
          multiple
          variant="outline"
          value={days}
          onValueChange={setDays}
        >
          {DAYS.map((day) => (
            <ToggleGroupItem
              key={day.value}
              value={day.value}
              aria-label={day.label}
            >
              {day.short}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldSet>
    </div>
  )
}
