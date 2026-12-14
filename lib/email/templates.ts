import "server-only"

import { siteConfig } from "@/lib/site"

// The messages the app sends, in Spanish. Each returns subject, text and
// html for sendEmail() (email.ts). Escape every value that came from a user
// with escapeHtml before it goes into the HTML.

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

const MUTED = "color: #666; font-size: 14px;"

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="es">
  <body style="margin: 0; padding: 24px; background-color: #ffffff;">
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #09090b;">
      <h2 style="margin-top: 0;">${escapeHtml(title)}</h2>
      ${body}
      <p style="${MUTED} margin-top: 32px;">${escapeHtml(siteConfig.name)}</p>
    </div>
  </body>
</html>`
}

function button(url: string, label: string): string {
  return `<a href="${escapeHtml(url)}" style="display: inline-block; padding: 12px 24px; background-color: #000; color: #fff; text-decoration: none; border-radius: 6px;">${escapeHtml(label)}</a>`
}

/** A /contacto message, sent to CONTACT_TO with the visitor as reply-to. */
export function contactEmail(values: {
  name: string
  email: string
  message: string
}): Email {
  const subject = `Mensaje de contacto de ${values.name}`
  const text = [
    `Nombre: ${values.name}`,
    `Correo: ${values.email}`,
    "",
    values.message,
    "",
    "Responde a este correo para contestarle directamente.",
  ].join("\n")
  const message = escapeHtml(values.message).replace(/\r?\n/g, "<br>")
  const html = layout(
    "Nuevo mensaje de contacto",
    `<p><strong>Nombre:</strong> ${escapeHtml(values.name)}<br>
      <strong>Correo:</strong> ${escapeHtml(values.email)}</p>
      <p style="padding: 12px 16px; background-color: #f4f4f5; border-radius: 6px;">${message}</p>
      <p style="${MUTED}">Responde a este correo para contestarle directamente.</p>`
  )
  return { subject, text, html }
}

// The two below are for auth (not wired up yet): an auth library such as
// Better Auth calls them with the link it generated.

/** Email-address verification after sign-up. */
export function verificationEmail(url: string): Email {
  const subject = "Verifica tu correo electrónico"
  const text = [
    "Abre este enlace para verificar tu cuenta:",
    url,
    "",
    "Si no creaste una cuenta, puedes ignorar este correo.",
    "El enlace vence en 24 horas.",
  ].join("\n")
  const html = layout(
    subject,
    `<p>Haz clic en el botón para verificar tu cuenta:</p>
      ${button(url, "Verificar correo")}
      <p style="${MUTED} margin-top: 16px;">Si no creaste una cuenta, puedes ignorar este correo.</p>
      <p style="${MUTED}">El enlace vence en 24 horas.</p>`
  )
  return { subject, text, html }
}

/** Password reset (/recuperar sends it, the link opens /restablecer). */
export function resetPasswordEmail(url: string): Email {
  const subject = "Restablece tu contraseña"
  const text = [
    "Abre este enlace para crear una nueva contraseña:",
    url,
    "",
    "Si no solicitaste este cambio, puedes ignorar este correo.",
    "El enlace vence en 1 hora.",
  ].join("\n")
  const html = layout(
    subject,
    `<p>Haz clic en el botón para crear una nueva contraseña:</p>
      ${button(url, "Restablecer contraseña")}
      <p style="${MUTED} margin-top: 16px;">Si no solicitaste este cambio, puedes ignorar este correo.</p>
      <p style="${MUTED}">El enlace vence en 1 hora.</p>`
  )
  return { subject, text, html }
}
