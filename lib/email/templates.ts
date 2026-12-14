import "server-only"

import { siteConfig } from "@/lib/site"

// The messages the app sends, in Spanish. Each returns subject, text and
// html for sendEmail() (email.ts). Escape every value that came from a user
// with escapeHtml before it goes into the HTML.
//
// Email clients ignore <style> blocks, classes and most modern CSS (Outlook
// on Windows renders with Word), so the layout is tables with inline styles
// only. The colors are hex mirrors of the light theme in app/globals.css;
// emails stay light, since clients repaint dark mode on their own.

const COLOR = {
  page: "#f4f4f5", // --muted
  card: "#ffffff", // --card
  border: "#e4e4e7", // --border
  heading: "#09090b", // --foreground
  text: "#3f3f46",
  muted: "#71717a", // --muted-foreground
  button: "#18181b", // --primary
  buttonText: "#fafafa", // --primary-foreground
}

const FONT =
  "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

/** Makes text safe to place inside HTML, attributes included. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

type Email = { subject: string; text: string; html: string }

// ── Building blocks (each returns HTML; arguments are already safe) ──────

function heading(text: string): string {
  return `<h1 style="margin: 0 0 24px; font-size: 22px; line-height: 30px; font-weight: 600; letter-spacing: -0.01em; color: ${COLOR.heading};">${text}</h1>`
}

function paragraph(html: string): string {
  return `<p style="margin: 0 0 16px; font-size: 15px; line-height: 24px; color: ${COLOR.text};">${html}</p>`
}

function note(html: string): string {
  return `<p style="margin: 0 0 8px; font-size: 13px; line-height: 20px; color: ${COLOR.muted};">${html}</p>`
}

/** A full-width button. Table cell + link, so Outlook keeps the color. */
function button(href: string, label: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 8px 0 24px;">
  <tr>
    <td align="center" bgcolor="${COLOR.button}" style="border-radius: 8px;">
      <a href="${href}" target="_blank" style="display: block; padding: 12px 20px; font-family: ${FONT}; font-size: 15px; line-height: 20px; font-weight: 600; color: ${COLOR.buttonText}; text-decoration: none; border-radius: 8px;">${label}</a>
    </td>
  </tr>
</table>`
}

/** "If the button doesn't work" link for clients that strip buttons. */
function fallbackLink(url: string): string {
  const safe = escapeHtml(url)
  return note(
    `Si el botón no funciona, copia y pega este enlace en tu navegador:<br><a href="${safe}" target="_blank" style="color: ${COLOR.muted}; word-break: break-all;">${safe}</a>`
  )
}

/** Label/value rows, like the app's DescriptionList. */
function details(rows: [label: string, valueHtml: string][]): string {
  const cells = rows
    .map(
      ([label, value]) => `<tr>
    <td style="padding: 6px 16px 6px 0; width: 80px; vertical-align: top; font-size: 13px; line-height: 20px; color: ${COLOR.muted};">${label}</td>
    <td style="padding: 6px 0; font-size: 14px; line-height: 20px; color: ${COLOR.heading};">${value}</td>
  </tr>`
    )
    .join("")
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 20px; border-top: 1px solid ${COLOR.border}; border-bottom: 1px solid ${COLOR.border};">${cells}</table>`
}

/** A quoted block of user text: escaped, line breaks kept. */
function quote(text: string): string {
  const html = escapeHtml(text).replace(/\r?\n/g, "<br>")
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 24px;">
  <tr>
    <td bgcolor="${COLOR.page}" style="padding: 16px 20px; border-radius: 8px; font-size: 15px; line-height: 24px; color: ${COLOR.heading};">${html}</td>
  </tr>
</table>`
}

/**
 * The frame every message shares: the site's name, a white card, and a
 * footer line. `preview` is the text inboxes show after the subject.
 */
function layout({
  title,
  preview,
  body,
  footer,
}: {
  title: string
  preview: string
  body: string
  footer: string
}): string {
  const site = escapeHtml(siteConfig.name)
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${COLOR.page}; -webkit-text-size-adjust: 100%;">
<div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent;">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.page}" style="background-color: ${COLOR.page};">
  <tr>
    <td align="center" style="padding: 32px 16px; font-family: ${FONT};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 560px;">
        <tr>
          <td style="padding: 0 4px 16px; font-size: 15px; line-height: 20px; font-weight: 600; color: ${COLOR.heading};">${site}</td>
        </tr>
        <tr>
          <td bgcolor="${COLOR.card}" style="padding: 36px 32px 28px; background-color: ${COLOR.card}; border: 1px solid ${COLOR.border}; border-radius: 12px;">
            ${body}
          </td>
        </tr>
        <tr>
          <td style="padding: 20px 4px 0; font-size: 12px; line-height: 18px; color: ${COLOR.muted};">${footer}</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}

function greeting(name?: string): string {
  return name ? `Hola ${name},` : "Hola,"
}

// ── Messages ──────────────────────────────────────────────────────────────

/** A /contacto message, sent to CONTACT_TO with the visitor as reply-to. */
export function contactEmail(values: {
  /** Short label of what it's about ("Sugerencia", "Problema"…). */
  topic: string
  name: string
  email: string
  message: string
}): Email {
  const subject = `${values.topic} de ${values.name}`
  const text = [
    `Nuevo mensaje por el formulario de contacto de ${siteConfig.name}.`,
    "",
    `Tema: ${values.topic}`,
    `Nombre: ${values.name}`,
    `Correo: ${values.email}`,
    "",
    values.message,
    "",
    "Responde a este correo para contestarle directamente.",
  ].join("\n")

  const name = escapeHtml(values.name)
  const email = escapeHtml(values.email)
  // The address goes in as typed: Gmail doesn't decode it in a mailto link
  // (%40 for "@" leaves "To" empty), and emailSchema only lets through
  // characters that are safe there. Only the subject is encoded.
  const replyHref = `mailto:${values.email}?subject=${encodeURIComponent(`Re: ${subject}`)}`
  const html = layout({
    title: subject,
    preview: values.message.slice(0, 120),
    body: [
      heading("Nuevo mensaje de contacto"),
      details([
        ["Tema", escapeHtml(values.topic)],
        ["Nombre", name],
        [
          "Correo",
          `<a href="mailto:${email}" style="color: ${COLOR.heading};">${email}</a>`,
        ],
      ]),
      quote(values.message),
      button(escapeHtml(replyHref), `Responder a ${name}`),
      note(
        "También puedes responder a este correo: la respuesta le llega a quien escribió."
      ),
    ].join("\n"),
    footer: `Recibiste este mensaje por el formulario de contacto de ${escapeHtml(siteConfig.name)}.`,
  })
  return { subject, text, html }
}

// The two below are for auth (not wired up yet): an auth library such as
// Better Auth calls them with the link it generated and the user's name.

/** Email-address verification after sign-up. */
export function verificationEmail({
  url,
  name,
}: {
  url: string
  name?: string
}): Email {
  const subject = "Verifica tu correo electrónico"
  const text = [
    greeting(name),
    "",
    `Gracias por registrarte en ${siteConfig.name}. Abre este enlace para verificar tu correo electrónico:`,
    url,
    "",
    "El enlace vence en 24 horas. Si no creaste una cuenta, puedes ignorar este correo.",
  ].join("\n")
  const html = layout({
    title: subject,
    preview: "Confirma tu correo para activar tu cuenta.",
    body: [
      heading(`Te damos la bienvenida a ${escapeHtml(siteConfig.name)}`),
      paragraph(escapeHtml(greeting(name))),
      paragraph(
        "Gracias por registrarte. Verifica tu dirección de correo electrónico con el botón de abajo:"
      ),
      button(escapeHtml(url), "Verificar correo electrónico"),
      paragraph("Si no creaste una cuenta, puedes ignorar este correo."),
      note("El enlace vence en 24 horas, por seguridad."),
      fallbackLink(url),
    ].join("\n"),
    footer: `Recibiste este correo porque alguien se registró en ${escapeHtml(siteConfig.name)} con esta dirección.`,
  })
  return { subject, text, html }
}

/** Password reset (/recuperar sends it, the link opens /restablecer). */
export function resetPasswordEmail({
  url,
  name,
}: {
  url: string
  name?: string
}): Email {
  const subject = "Restablece tu contraseña"
  const text = [
    greeting(name),
    "",
    `Recibimos una solicitud para restablecer tu contraseña de ${siteConfig.name}. Abre este enlace para crear una nueva:`,
    url,
    "",
    "El enlace vence en 1 hora. Si no lo solicitaste, puedes ignorar este correo: tu contraseña no cambia.",
  ].join("\n")
  const html = layout({
    title: subject,
    preview: "Crea una nueva contraseña con el enlace de este correo.",
    body: [
      heading("Restablece tu contraseña"),
      paragraph(escapeHtml(greeting(name))),
      paragraph(
        "Recibimos una solicitud para restablecer tu contraseña. Crea una nueva con el botón de abajo:"
      ),
      button(escapeHtml(url), "Crear nueva contraseña"),
      paragraph(
        "Si no lo solicitaste, puedes ignorar este correo: tu contraseña no cambia."
      ),
      note("El enlace vence en 1 hora, por seguridad."),
      fallbackLink(url),
    ].join("\n"),
    footer: `Recibiste este correo porque se pidió restablecer la contraseña de tu cuenta en ${escapeHtml(siteConfig.name)}.`,
  })
  return { subject, text, html }
}
