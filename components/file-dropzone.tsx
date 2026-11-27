"use client"

import * as React from "react"
import { FileIcon, UploadIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatBytes } from "@/lib/format"
import { cn } from "@/lib/utils"

type FileDropzoneProps = {
  /** The chosen files. Always an array; with `multiple` off it holds 0 or 1. */
  value: File[]
  onChange: (files: File[]) => void
  /** For the picker (`image/png,image/jpeg`). Dropped files skip it, so the
   *  schema must check the type too. */
  accept?: string
  /** Add to the list instead of replacing the file. */
  multiple?: boolean
  disabled?: boolean
  /** Goes on the "Elegir" button, which is what the field's label names. */
  id?: string
  ref?: React.Ref<HTMLButtonElement>
  onBlur?: () => void
  "aria-invalid"?: boolean
  "aria-describedby"?: string
  /** Layout only. */
  className?: string
}

const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`

/**
 * Pick files with the button (keyboard, phones: it opens the camera or
 * gallery) or drop them on the zone. It only collects them: type, size and
 * count rules belong in the Zod schema, so they run in the browser and again
 * in the Server Action. Images get a thumbnail.
 */
export function FileDropzone({
  value,
  onChange,
  accept,
  multiple = false,
  disabled = false,
  id,
  ref,
  onBlur,
  className,
  ...aria
}: FileDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)

  function add(files: FileList | null) {
    if (!files?.length) return
    const incoming = Array.from(files)
    if (!multiple) {
      onChange(incoming.slice(0, 1))
      return
    }
    // The same file chosen twice stays once.
    const seen = new Set(value.map(fileKey))
    onChange([...value, ...incoming.filter((file) => !seen.has(fileKey(file)))])
  }

  function remove(file: File) {
    onChange(value.filter((item) => item !== file))
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        data-slot="file-dropzone"
        data-dragging={dragging || undefined}
        data-disabled={disabled || undefined}
        aria-invalid={aria["aria-invalid"]}
        onDragOver={(event) => {
          if (disabled) return
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          // Moving onto a child also fires dragleave; only reset on leaving.
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            setDragging(false)
          }
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (!disabled) add(event.dataTransfer.files)
        }}
        className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-input bg-input/20 px-4 py-6 text-center transition-colors aria-invalid:border-destructive data-dragging:border-ring data-dragging:bg-muted dark:bg-input/30 data-disabled:opacity-50"
      >
        <UploadIcon className="size-5 text-muted-foreground" aria-hidden />
        {/* Dragging only exists with a mouse. */}
        <p className="text-muted-foreground pointer-coarse:hidden">
          Arrastra {multiple ? "los archivos" : "el archivo"} aquí o
        </p>
        <Button
          ref={ref}
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onBlur={onBlur}
          {...aria}
        >
          {multiple ? "Elegir archivos" : "Elegir archivo"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          hidden
          tabIndex={-1}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(event) => {
            add(event.target.files)
            // Lets the same file be chosen again after removing it.
            event.target.value = ""
          }}
        />
      </div>

      {value.length > 0 && (
        // text-foreground: an invalid Field turns its contents red, but the
        // error names the file at fault; the rest of the list isn't wrong.
        <ul
          aria-label="Archivos elegidos"
          className="flex flex-col gap-1 text-foreground"
        >
          {value.map((file) => (
            <li
              key={fileKey(file)}
              className="flex items-center gap-2 rounded-md border px-2 py-1"
            >
              <FileThumbnail file={file} />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {formatBytes(file.size)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled}
                onClick={() => remove(file)}
              >
                <XIcon />
                <span className="sr-only">Quitar {file.name}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {/* Announces changes to the list for screen readers. */}
      <p className="sr-only" aria-live="polite">
        {value.length === 1
          ? "1 archivo elegido"
          : `${value.length} archivos elegidos`}
      </p>
    </div>
  )
}

function FileThumbnail({ file }: { file: File }) {
  // A blob URL lives until revoked: create it when the <img> mounts and
  // revoke it when it unmounts (React 19 ref cleanup).
  const attach = React.useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return
      const url = URL.createObjectURL(file)
      img.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file]
  )

  if (!file.type.startsWith("image/")) {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
        <FileIcon className="size-4" aria-hidden />
      </span>
    )
  }
  return (
    // A local blob URL: next/image can't optimize it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={attach}
      alt=""
      className="size-8 shrink-0 rounded bg-muted object-cover"
    />
  )
}
