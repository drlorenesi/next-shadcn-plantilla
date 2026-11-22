"use server"

import { actionClient } from "@/lib/safe-action"

import { contactSchema } from "./schema"

export const sendContactMessage = actionClient
  .inputSchema(contactSchema)
  .action(async ({ parsedInput }) => {
    // `parsedInput` has passed contactSchema on the server. Each project
    // fills this in: send the email (Resend, SMTP, …) or store the message,
    // and add spam protection (rate limit, honeypot or captcha).
    void parsedInput

    return { ok: true }
  })
