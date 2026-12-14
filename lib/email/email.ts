import "server-only"

import nodemailer from "nodemailer"
import { z } from "zod"

// Sends email over SMTP with Nodemailer. Optional: until SMTP_HOST is set,
// emailConfigured() is false and callers decide what to do (the contact form
// logs a warning and still answers). Once it's set, every other variable is
// checked, and a missing or malformed one throws naming it (never its value).
// The messages themselves live in templates.ts.

const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToUndefined, schema.optional())

const envSchema = z
  .object({
    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(65535).default(587)
    ),
    // Unset: TLS from the start on 465 (SMTPS), STARTTLS on any other port.
    SMTP_SECURE: optional(z.enum(["true", "false"])),
    // Both or neither: a relay on the company network may take mail without
    // a login.
    SMTP_USER: optional(z.string()),
    SMTP_PASS: optional(z.string()),
    // "Name <address>" or a bare address. It must be an address the SMTP
    // account may send as, or the server (or the recipient's SPF/DMARC
    // checks) will refuse it.
    SMTP_FROM: z.string().min(1),
    // Where /contacto's messages go. Comma-separated for several people.
    CONTACT_TO: optional(z.string()),
  })
  .refine((env) => !env.SMTP_USER === !env.SMTP_PASS, {
    path: ["SMTP_PASS"],
    error: "set SMTP_USER and SMTP_PASS together, or neither",
  })

type Env = z.infer<typeof envSchema>

/** True once SMTP_HOST is set. The rest is checked when a message is sent. */
export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim())
}

function readEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n")
    throw new Error(`Invalid email (SMTP) configuration:\n${issues}`)
  }
  return parsed.data
}

/** The CONTACT_TO addresses, or [] when unset. */
export function contactRecipients(): string[] {
  const raw = readEnv().CONTACT_TO ?? ""
  return raw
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
// loaded) and kept on globalThis so hot reloads don't build another.
const globalForEmail = globalThis as unknown as { __smtpMailer?: Mailer }

function mailer(): Mailer {
  if (!emailConfigured()) {
    throw new Error("Email isn't configured: SMTP_HOST is empty.")
  }
  globalForEmail.__smtpMailer ??= createMailer(readEnv())
  return globalForEmail.__smtpMailer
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
  globalForEmail.__smtpMailer?.close()
  globalForEmail.__smtpMailer = undefined
}
