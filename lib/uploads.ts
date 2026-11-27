// Upload limits and checks shared by forms (browser) and Server Actions.
// Plain module: no "use client", no server-only imports.

/**
 * Most bytes one Server Action request may carry in files. Keep it below
 * `experimental.serverActions.bodySizeLimit` in next.config.ts (4.5 MB, which
 * is also Vercel's cap on a function's request body): multipart adds some
 * overhead. Larger files should go straight from the browser to storage
 * (a presigned URL from S3/R2, or Vercel Blob's client upload), not through
 * an action.
 */
export const MAX_UPLOAD_BYTES = 4_000_000

/** Image types the app accepts. No SVG: it can carry scripts. */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
export type ImageType = (typeof IMAGE_TYPES)[number]

/** For an <input type="file" accept="…">. */
export const IMAGE_ACCEPT = IMAGE_TYPES.join(",")

/**
 * The image type a file's first bytes say it is, or null. A file's `type`
 * comes from its extension, which anyone can rename, so the server checks
 * the content before trusting it.
 */
export async function sniffImageType(file: Blob): Promise<ImageType | null> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte)

  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg"
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png"
  }
  // "RIFF" …size… "WEBP"
  if (
    startsWith([0x52, 0x49, 0x46, 0x46]) &&
    startsWith([0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp"
  }
  return null
}
