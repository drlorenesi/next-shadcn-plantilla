"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"

import { DateField } from "@/components/date-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import {
  addDaysISO,
  endOfYearISO,
  previousMonthISO,
  startOfMonthISO,
} from "@/lib/dates"
import { dateRangeSchema, type DateRange } from "@/lib/validation"

type ReportFiltersProps = {
  /** Values the form starts with: the URL's range, or this month so far. */
  defaultValues: DateRange
  /** The range currently in the URL, if valid. Submitting it again refreshes. */
  current: DateRange | null
  /** Today in APP_TIME_ZONE, from the server so presets match its clock. */
  today: string
}

/**
 * Start/end date form for a report. Submitting puts the range in the URL
 * (?inicio=…&fin=…), and the page's Server Component loads the data for it.
 */
export function ReportFilters({
  defaultValues,
  current,
  today,
}: ReportFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = React.useTransition()

  const form = useForm<DateRange>({
    resolver: zodResolver(dateRangeSchema),
    defaultValues,
  })
  // Follow the URL: after a submit, back/forward or a link, the form shows
  // the range the results below are for.
  React.useEffect(() => {
    form.reset({ inicio: defaultValues.inicio, fin: defaultValues.fin })
  }, [form, defaultValues.inicio, defaultValues.fin])

  const [inicio, fin] = useWatch({
    control: form.control,
    name: ["inicio", "fin"],
  })

  const maxDate = endOfYearISO(today)

  const presets: { label: string; range: DateRange }[] = [
    {
      label: "Este mes",
      range: { inicio: startOfMonthISO(today), fin: today },
    },
    {
      label: "Mes pasado",
      range: {
        inicio: previousMonthISO(today).start,
        fin: previousMonthISO(today).end,
      },
    },
    {
      label: "Últimos 7 días",
      range: { inicio: addDaysISO(today, -6), fin: today },
    },
    {
      label: "Este año",
      range: { inicio: `${today.slice(0, 4)}-01-01`, fin: today },
    },
  ]

  function load(range: DateRange) {
    startTransition(() => {
      const same =
        current?.inicio === range.inicio && current?.fin === range.fin
      if (same) {
        // Same URL: re-run the query instead of a no-op navigation.
        router.refresh()
      } else {
        router.push(`${pathname}?${new URLSearchParams(range)}`)
      }
    })
  }

  const onSubmit = form.handleSubmit(load)

  function applyPreset(range: DateRange) {
    const options = { shouldValidate: form.formState.isSubmitted }
    form.setValue("inicio", range.inicio, options)
    form.setValue("fin", range.fin, options)
    void onSubmit()
  }

  return (
    <Card className="w-full max-w-sm self-start">
      <CardContent>
        {/* method="get" (not the usual post, see AGENTS.md › Forms): the
            result *is* a URL with the range, and nothing here is sensitive.
            Before hydration the browser submits the hidden ISO fields below,
            landing on the same ?inicio=…&fin=… URL. */}
        <form method="get" noValidate onSubmit={onSubmit}>
          <input type="hidden" name="inicio" value={inicio} />
          <input type="hidden" name="fin" value={fin} />
          <FieldGroup>
            <Controller
              name="inicio"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  orientation="horizontal"
                  data-invalid={fieldState.invalid}
                >
                  {/* h-7 matches the input, so the label stays centered on
                      it when an error grows the content below. */}
                  <FieldLabel htmlFor="inicio" className="h-7">
                    Inicio
                  </FieldLabel>
                  <FieldContent className="w-3/5 flex-none">
                    <DateField
                      id="inicio"
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      max={maxDate}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid ? "inicio-error" : undefined
                      }
                    />
                    {fieldState.invalid && (
                      <FieldError
                        id="inicio-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </FieldContent>
                </Field>
              )}
            />
            <Controller
              name="fin"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  orientation="horizontal"
                  data-invalid={fieldState.invalid}
                >
                  {/* h-7 matches the input, so the label stays centered on
                      it when an error grows the content below. */}
                  <FieldLabel htmlFor="fin" className="h-7">
                    Fin
                  </FieldLabel>
                  <FieldContent className="w-3/5 flex-none">
                    <DateField
                      id="fin"
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      max={maxDate}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid ? "fin-error" : undefined
                      }
                    />
                    {fieldState.invalid && (
                      <FieldError id="fin-error" errors={[fieldState.error]} />
                    )}
                  </FieldContent>
                </Field>
              )}
            />
            <div className="flex flex-col gap-3">
              <div
                role="group"
                aria-label="Periodos rápidos"
                className="flex flex-wrap justify-center gap-1"
              >
                {presets.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isPending}
                    onClick={() => applyPreset(preset.range)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending && (
                  <Spinner data-icon="inline-start" aria-hidden="true" />
                )}
                {isPending ? "Consultando…" : "Consultar"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
