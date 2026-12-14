// Checks the SMTP settings in .env.local: connects and logs in, and with
// --send also delivers a test message to CONTACT_TO.
// Usage: npm run email:check            (connect and log in only)
//        npm run email:check -- --send  (also send a test message)
import {
  closeEmail,
  contactRecipients,
  emailSetupIssues,
  sendEmail,
  verifyEmail,
} from "../lib/email/email.ts"

const send = process.argv.includes("--send")

async function main() {
  const issues = emailSetupIssues()
  if (issues.length > 0) {
    // Off is a valid state (the contact form says nothing was sent), so
    // only a partial setup fails the check.
    const partial = Boolean(process.env.SMTP_HOST?.trim())
    console.log(
      `Email is off. Set these in .env.local (see .env.example):\n${issues
        .map((issue) => `  - ${issue}`)
        .join("\n")}`
    )
    if (partial) process.exitCode = 1
    return
  }

  const host = `${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 587}`
  process.stdout.write(`Connecting to ${host} and logging in… `)
  await verifyEmail()
  console.log("ok")

  const to = contactRecipients()
  if (!send) {
    console.log(
      to.length
        ? `Contact messages go to ${to.join(", ")}. Run with -- --send to send a test message there.`
        : "CONTACT_TO is empty: /contacto won't deliver messages until it's set."
    )
    return
  }
  if (to.length === 0) {
    throw new Error("CONTACT_TO is empty: nowhere to send the test message.")
  }
  process.stdout.write(`Sending a test message to ${to.join(", ")}… `)
  await sendEmail({
    to,
    subject: "Prueba de correo",
    text: "Si recibiste este mensaje, el envío de correo (SMTP) está configurado.",
  })
  console.log("sent. Check the inbox (and the spam folder).")
}

main()
  .catch((error: unknown) => {
    console.log("failed")
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(closeEmail)
