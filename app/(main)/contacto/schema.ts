import { z } from "zod"

import { emailSchema, nameSchema } from "@/lib/validation"

// What the message is about. The form shows label and description; the
// placeholder guides the message for that topic; `subject` starts the
// email's subject line, so the inbox can be sorted at a glance.
export const CONTACT_TOPICS = [
  {
    value: "feature",
    label: "Sugerir una función",
    description: "Algo que te gustaría que agregáramos.",
    placeholder: "¿Qué te gustaría poder hacer, y para qué te serviría?",
    subject: "Sugerencia",
  },
  {
    value: "feedback",
    label: "Opinión",
    description: "Qué te parece, qué te sirvió y qué cambiarías.",
    placeholder: "Qué te gustó, qué te costó entender, qué mejorarías…",
    subject: "Opinión",
  },
  {
    value: "problem",
    label: "Reportar un problema",
    description: "Algo que no funciona como esperabas.",
    placeholder: "Qué hiciste, qué esperabas que pasara y qué pasó.",
    subject: "Problema",
  },
  {
    value: "other",
    label: "Otro",
    description: "Una pregunta o cualquier otra cosa.",
    placeholder: "Escribe tu mensaje.",
    subject: "Mensaje",
  },
] as const

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"]

const TOPIC_VALUES = CONTACT_TOPICS.map((t) => t.value) as [
  ContactTopic,
  ...ContactTopic[],
]

export function contactTopic(value: ContactTopic) {
  return CONTACT_TOPICS.find((t) => t.value === value) ?? CONTACT_TOPICS[3]
}

// Shared by contact-form.tsx (instant feedback) and actions.ts (the server
// re-validates every submission).
export const contactSchema = z.object({
  topic: z.enum(TOPIC_VALUES, { error: "Elige un tema." }),
  name: nameSchema,
  email: emailSchema,
  message: z
    .string()
    .trim()
    .min(10, { error: "Escribe al menos 10 caracteres." })
    .max(2000, { error: "Usa como máximo 2000 caracteres." }),
  // Trap field (honeypot): hidden from people in contact-form.tsx, so only
  // bots fill it in. Any value passes validation, so a bot never sees an
  // error that gives the trap away; the action drops the message instead.
  website: z.string().optional(),
})

export type ContactValues = z.infer<typeof contactSchema>
