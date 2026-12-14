"use server"

// feature:email-start
import {
  contactRecipients,
  emailConfigured,
  sendEmail,
} from "@/lib/email/email"
import { contactEmail } from "@/lib/email/templates"
// feature:email-end
import { actionClient } from "@/lib/safe-action"

import { contactSchema } from "./schema"
// feature:email-start
import { contactTopic } from "./schema"
// feature:email-end

export const sendContactMessage = actionClient
  .inputSchema(contactSchema)
  .action(async ({ parsedInput }) => {
    // feature:email-start
    // `parsedInput` has passed contactSchema on the server. It's still
    // untrusted text: contactEmail() escapes it for the HTML, and the
    // visitor's address goes in replyTo (never `from`, never a raw header).
    // Spam protection (rate limit, honeypot or captcha) is still each
    // project's to add, before the form goes live.
    const to = emailConfigured() ? contactRecipients() : []
    if (to.length === 0) {
      // Not set up (a fresh clone, or a host without SMTP variables): the
      // form keeps working, and the log says the message went nowhere.
      console.warn(
        "[contacto] Message not sent: set SMTP_HOST, SMTP_FROM and CONTACT_TO to deliver it."
      )
      return { ok: true }
    }
    // A refused or unreachable server throws; handleServerError logs it and
    // the form shows the generic error toast.
    await sendEmail({
      to,
      replyTo: { name: parsedInput.name, address: parsedInput.email },
      ...contactEmail({
        ...parsedInput,
        topic: contactTopic(parsedInput.topic).subject,
      }),
    })
    // feature:email-end
    // feature:!email-start
    // `parsedInput` has passed contactSchema on the server. Each project
    // fills this in: send the email (Resend, SMTP, …) or store the message,
    // and add spam protection (rate limit, honeypot or captcha). The values
    // are still untrusted text: escape them in an HTML email, and pass them
    // through the provider's fields (e.g. replyTo) rather than building raw
    // email headers, which a newline in the input could inject into.
    void parsedInput
    // feature:!email-end

    return { ok: true }
  })
