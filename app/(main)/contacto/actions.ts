"use server"

// feature:email-start
import {
  contactRecipients,
  emailSetupIssues,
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
    // The trap field is filled: a bot. Drop the message but answer as if it
    // went through, so the bot learns nothing. The log keeps no values.
    if (parsedInput.website) {
      console.info("[contacto] Message dropped: the trap field was filled.")
      return { sent: true }
    }

    // feature:email-start
    // `parsedInput` has passed contactSchema on the server. It's still
    // untrusted text: contactEmail() escapes it for the HTML, and the
    // visitor's address goes in replyTo (never `from`, never a raw header).
    // The trap field above stops most bots; if spam still gets through, add
    // a rate limit or a captcha here (/docs/correo, "Antes de publicar").
    const to = contactRecipients()
    const issues = [
      ...emailSetupIssues(),
      ...(to.length === 0 ? ["CONTACT_TO: not set"] : []),
    ]
    if (issues.length === 0) {
      // A refused or unreachable server throws; handleServerError logs it
      // and the form shows the generic error toast.
      await sendEmail({
        to,
        replyTo: { name: parsedInput.name, address: parsedInput.email },
        ...contactEmail({
          ...parsedInput,
          topic: contactTopic(parsedInput.topic).subject,
        }),
      })
      return { sent: true }
    }
    // Email is off: never set up (a fresh clone), or its variables were
    // removed from the host on purpose (too much spam). The form tells the
    // visitor nothing was sent; the log says why, by variable name only.
    console.warn(`[contacto] Message not sent: ${issues.join("; ")}.`)
    // feature:email-end
    // feature:!email-start
    // `parsedInput` has passed contactSchema on the server. Each project
    // fills this in: send the email (Resend, SMTP, …) or store the message.
    // The trap field above stops most bots; add a rate limit or a captcha if
    // spam still gets through. The values
    // are still untrusted text: escape them in an HTML email, and pass them
    // through the provider's fields (e.g. replyTo) rather than building raw
    // email headers, which a newline in the input could inject into. Return
    // { sent: true } once it's delivered; until then the form tells the
    // visitor that nothing was sent.
    void parsedInput
    // feature:!email-end

    return { sent: false }
  })
