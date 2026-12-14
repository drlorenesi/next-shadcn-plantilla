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
    // feature:email-start
    // `parsedInput` has passed contactSchema on the server. It's still
    // untrusted text: contactEmail() escapes it for the HTML, and the
    // visitor's address goes in replyTo (never `from`, never a raw header).
    // Spam protection (rate limit, honeypot or captcha) is still each
    // project's to add, before the form goes live.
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
    // fills this in: send the email (Resend, SMTP, …) or store the message,
    // and add spam protection (rate limit, honeypot or captcha). The values
    // are still untrusted text: escape them in an HTML email, and pass them
    // through the provider's fields (e.g. replyTo) rather than building raw
    // email headers, which a newline in the input could inject into. Return
    // { sent: true } once it's delivered; until then the form tells the
    // visitor that nothing was sent.
    void parsedInput
    // feature:!email-end

    return { sent: false }
  })
