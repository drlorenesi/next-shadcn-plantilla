import { createSafeActionClient } from "next-safe-action"

// Shared client for every Server Action. Each action declares its Zod schema
// with `.inputSchema(schema)`, so input is re-validated on the server no
// matter what the browser sent. Keep the default "formatted" validation-error
// shape: the react-hook-form adapter maps it onto the form's fields.
//
// A project with auth adds a second client here, e.g.
// `export const authActionClient = actionClient.use(async ({ next }) => { …session check… })`.
export const actionClient = createSafeActionClient({
  // Unexpected errors never reach the browser as-is: log them here and send a
  // generic Spanish message. Expected failures don't throw: use
  // `returnValidationErrors` (field or form level) or `returnServerError`
  // (business errors with your own message). See AGENTS.md, Forms.
  handleServerError(error) {
    console.error("Action error:", error)
    return "Algo salió mal. Inténtalo de nuevo."
  },
})
