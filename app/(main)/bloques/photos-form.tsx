"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import { Controller } from "react-hook-form"

import { FileDropzone } from "@/components/file-dropzone"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { formatBytes } from "@/lib/format"
import { IMAGE_ACCEPT, MAX_UPLOAD_BYTES } from "@/lib/uploads"

import { uploadDemoPhotos } from "./actions"
import { MAX_PHOTOS, photosSchema } from "./schema"

/**
 * Reference for uploading files through a Server Action. The files travel
 * as File objects inside the action's input (React serializes them), so the
 * same Zod schema validates them in the browser and on the server.
 */
export function PhotosForm() {
  const { form, action, handleSubmitWithAction, resetFormAndAction } =
    useHookFormAction(uploadDemoPhotos, zodResolver(photosSchema), {
      formProps: { defaultValues: { photos: [] } },
      actionProps: {
        onSuccess: ({ data }) => {
          toast.add({
            type: "success",
            title:
              data?.count === 1
                ? "1 foto válida"
                : `${data?.count ?? 0} fotos válidas`,
            description: `${formatBytes(data?.bytes ?? 0)}. Es una demostración: no se guardó nada.`,
          })
          resetFormAndAction()
        },
        onError: ({ error }) => {
          if (error.serverError) {
            toast.add({
              type: "error",
              title: "No se pudieron subir las fotos",
              description: error.serverError,
            })
          }
        },
      },
    })

  return (
    // method="post" also sends files as multipart if it's submitted before
    // hydration; with the default GET they would be dropped.
    <form method="post" noValidate onSubmit={handleSubmitWithAction}>
      <FieldGroup>
        <Controller
          name="photos"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="photos">Fotos del producto</FieldLabel>
              <FileDropzone
                ref={field.ref}
                id="photos"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                accept={IMAGE_ACCEPT}
                multiple
                disabled={action.isPending}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? "photos-error" : "photos-hint"
                }
              />
              {fieldState.invalid ? (
                <FieldError id="photos-error" errors={[fieldState.error]} />
              ) : (
                <FieldDescription id="photos-hint">
                  JPG, PNG o WebP. Hasta {MAX_PHOTOS} fotos y{" "}
                  {formatBytes(MAX_UPLOAD_BYTES)} en total.
                </FieldDescription>
              )}
            </Field>
          )}
        />
        {form.formState.errors.root && (
          <FieldError errors={[form.formState.errors.root]} />
        )}
        <Field orientation="horizontal">
          <Button type="submit" disabled={action.isPending}>
            {action.isPending && (
              <Spinner data-icon="inline-start" aria-hidden="true" />
            )}
            {action.isPending ? "Subiendo…" : "Subir fotos"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
