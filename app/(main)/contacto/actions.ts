"use server"

import { actionClient } from "@/lib/safe-action"

import { contactSchema } from "./schema"

export const sendContactMessage = actionClient
  .inputSchema(contactSchema)
  .action(async ({ parsedInput }) => {
    // `parsedInput` has passed contactSchema on the server. Each project
    // fills this in: send the email (Resend, SMTP, …) or store the message,
    // and add spam protection (rate limit, honeypot or captcha). The values
    // are still untrusted text: escape them in an HTML email, and pass them
    // through the provider's fields (e.g. replyTo) rather than building raw
    // email headers, which a newline in the input could inject into.
    void parsedInput

    return { ok: true }
  })
