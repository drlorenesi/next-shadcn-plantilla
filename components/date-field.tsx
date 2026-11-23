"use client"

import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { es } from "react-day-picker/locale"

import { Calendar } from "@/components/ui/calendar"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  MIN_DATE,
  formatDisplayDate,
  formatISODate,
  isISODate,
  parseDisplayDate,
  parseISODate,
} from "@/lib/dates"

type DateFieldProps = {
  id: string
  /** "YYYY-MM-DD", "" when empty, or the raw text when it isn't a valid date. */
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  ref?: React.Ref<HTMLInputElement>
  /** Earliest selectable date, "YYYY-MM-DD". */
  min?: string
  /** Latest selectable date, "YYYY-MM-DD". */
  max: string
  disabled?: boolean
  "aria-invalid"?: boolean
  "aria-describedby"?: string
}

// Text shown in the input for a value.
function toText(value: string) {
  return isISODate(value) ? formatDisplayDate(value) : value
}

// Value for the text in the input: ISO when it parses, otherwise the raw text
// so the schema reports "Ingresa una fecha válida".
function toValue(text: string) {
  return parseDisplayDate(text) ?? text.trim()
}

/**
 * A date typed as DD/MM/YYYY, with a calendar (Spanish, month/year dropdowns,
 * limited to min…max) in a popover. Its value is an ISO string, so it drops
 * into a React Hook Form <Controller>. ArrowDown in the input opens the
 * calendar.
 */
export function DateField({
  id,
  value,
  onChange,
  onBlur,
  ref,
  min = MIN_DATE,
  max,
  disabled,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: DateFieldProps) {
  const [text, setText] = React.useState(() => toText(value))
  const [open, setOpen] = React.useState(false)
  const [month, setMonth] = React.useState<Date | undefined>()

  // Follow changes made outside the input (calendar, presets, form reset)
  // without overwriting what the person is typing.
  const [prevValue, setPrevValue] = React.useState(value)
  if (value !== prevValue) {
    setPrevValue(value)
    if (value !== toValue(text)) setText(toText(value))
  }

  const minDate = parseISODate(min)
  const maxDate = parseISODate(max)
  const selected = isISODate(value) ? parseISODate(value) : undefined

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      // Open on the selected month, or the latest allowed one.
      setMonth(selected ?? maxDate)
    }
    setOpen(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <InputGroup data-disabled={disabled}>
        <InputGroupInput
          ref={ref}
          id={id}
          value={text}
          placeholder="DD/MM/AAAA"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          onChange={(event) => {
            setText(event.target.value)
            onChange(toValue(event.target.value))
          }}
          onBlur={() => {
            // Normalize "1/11/2026" or "01112026" to "01/11/2026".
            const parsed = parseDisplayDate(text)
            if (parsed) setText(formatDisplayDate(parsed))
            onBlur?.()
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault()
              handleOpenChange(true)
            }
          }}
        />
        <InputGroupAddon align="inline-end">
          <PopoverTrigger
            disabled={disabled}
            render={
              <InputGroupButton
                variant="ghost"
                size="icon-xs"
                aria-label="Abrir calendario"
              />
            }
          >
            <CalendarIcon />
          </PopoverTrigger>
        </InputGroupAddon>
      </InputGroup>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="single"
          required
          locale={es}
          // The es locale starts weeks on Monday; calendars in Guatemala
          // (and the legacy app this replaces) start on Sunday.
          weekStartsOn={0}
          captionLayout="dropdown"
          selected={selected}
          month={month}
          onMonthChange={setMonth}
          startMonth={minDate}
          endMonth={maxDate}
          disabled={[{ before: minDate }, { after: maxDate }]}
          onSelect={(date) => {
            if (!date) return
            const iso = formatISODate(date)
            setText(formatDisplayDate(iso))
            onChange(iso)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
