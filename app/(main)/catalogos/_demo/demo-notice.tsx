import { InfoIcon } from "lucide-react"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { countChanges } from "@/data/store"

import { ResetDemoButton } from "./reset-demo-button"

/**
 * Explains where a visitor's catalog edits live (their own cookie, for a day)
 * and offers to undo them. Shown on the catalog lists. Demo only.
 */
export async function DemoNotice() {
  const changes = await countChanges()
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>Datos de ejemplo</AlertTitle>
      <AlertDescription>
        Tus cambios se guardan solo en este navegador durante 24 horas y nadie
        más los ve.
        {changes > 0 &&
          ` Tienes ${changes} ${changes === 1 ? "registro cambiado" : "registros cambiados"}.`}
      </AlertDescription>
      {changes > 0 && (
        <AlertAction>
          <ResetDemoButton />
        </AlertAction>
      )}
    </Alert>
  )
}
