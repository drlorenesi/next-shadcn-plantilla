import "server-only"

import nodemailer from "nodemailer"
import { z } from "zod"

// Sends email over SMTP with Nodemailer. Optional: until every required
// variable is set and valid, emailConfigured() is false and callers decide
// what to do (the contact form tells the visitor nothing was sent). Problems
// are reported by variable name, never its value. Removing the variables
// from a host turns sending off without a deploy of new code.
// The messages themselves live in templates.ts.

const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToUndefined, schema.optional())

const required = z.preprocess(emptyToUndefined, z.string({ error: "not set" }))

const envSchema = z
  .object({
    SMTP_HOST: required,
    SMTP_PORT: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: "not a port number" })
        .int({ error: "not a port number" })
        .min(1, { error: "not a port number" })
        .max(65535, { error: "not a port number" })
        .default(587)
    ),
    // Unset: TLS from the start on 465 (SMTPS), STARTTLS on any other port.
    SMTP_SECURE: optional(
      z.enum(["true", "false"], { error: "use true or false" })
    ),
    // Both or neither: a relay on the company network may take mail without
    // a login.
    SMTP_USER: optional(z.string()),
    SMTP_PASS: optional(z.string()),
    // "Name <address>" or a bare address. It must be an address the SMTP
    // account may send as, or the server (or the recipient's SPF/DMARC
    // checks) will refuse it.
    SMTP_FROM: required,
  })
  .refine((env) => !env.SMTP_USER === !env.SMTP_PASS, {
    path: ["SMTP_PASS"],
    error: "set SMTP_USER and SMTP_PASS together, or neither",
  })

type Env = z.infer<typeof envSchema>

/**
 * What keeps email from sending: one line per variable that's missing or
 * malformed ("SMTP_HOST: not set"), never a value. [] when it's ready.
 */
export function emailSetupIssues(): string[] {
  const parsed = envSchema.safeParse(process.env)
  if (parsed.success) return []
  return parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
}

/** True when every required SMTP variable is set and valid. */
export function emailConfigured(): boolean {
  return emailSetupIssues().length === 0
}

function readEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    throw new Error(
      `Email (SMTP) isn't configured:\n${emailSetupIssues()
        .map((issue) => `  - ${issue}`)
        .join("\n")}`
    )
  }
  return parsed.data
}

/** Where /contacto's messages go: the CONTACT_TO addresses, [] when unset. */
export function contactRecipients(): string[] {
  return (process.env.CONTACT_TO ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean)
}

type Mailer = ReturnType<typeof createMailer>

function createMailer(env: Env) {
  const secure = env.SMTP_SECURE
    ? env.SMTP_SECURE === "true"
    : env.SMTP_PORT === 465
  return nodemailer.createTransport(
    {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure,
      // With a login, refuse to continue unless the connection is encrypted
      // (STARTTLS on 587), so the password never travels in plain text.
      requireTLS: !secure && Boolean(env.SMTP_USER),
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
      // Nodemailer waits up to 2 minutes to connect and 10 for a reply by
      // default. A visitor's form shouldn't hang that long.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    },
    { from: env.SMTP_FROM }
  )
}

// One transporter per process, built on first use (after .env.local has
// loaded) and kept on globalThis so hot reloads don't build another. It's
// rebuilt when the settings change (next dev reloads .env.local).
const globalForEmail = globalThis as unknown as {
  __smtpMailer?: { key: string; mailer: Mailer }
}

function mailer(): Mailer {
  const env = readEnv()
  const key = JSON.stringify(env)
  const cached = globalForEmail.__smtpMailer
  if (cached?.key === key) return cached.mailer
  cached?.mailer.close()
  const created = createMailer(env)
  globalForEmail.__smtpMailer = { key, mailer: created }
  return created
}

export type EmailMessage = {
  to: string | string[]
  subject: string
  /** Plain-text body. Always sent, for clients that don't show HTML. */
  text: string
  /** HTML body. Escape anything that came from a user (escapeHtml). */
  html?: string
  /**
   * Where replies go. Never put a visitor's address in `from`: it would fail
   * SPF/DMARC and land in spam. Pass it here as { name, address }, which
   * Nodemailer encodes safely.
   */
  replyTo?: string | { name: string; address: string }
}

/** Sends one message from SMTP_FROM. Throws when the server refuses it. */
export async function sendEmail(message: EmailMessage): Promise<void> {
  await mailer().sendMail({
    ...message,
    // A newline in a subject built from user input must not start a new
    // header line.
    subject: message.subject.replace(/[\r\n]+/g, " "),
  })
}

/** Connects and logs in without sending anything (npm run email:check). */
export async function verifyEmail(): Promise<void> {
  await mailer().verify()
}

/** Closes the transporter's connections (scripts end faster). */
export function closeEmail(): void {
  globalForEmail.__smtpMailer?.mailer.close()
  globalForEmail.__smtpMailer = undefined
}
