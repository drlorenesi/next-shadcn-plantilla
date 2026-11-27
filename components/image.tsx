"use client"

import * as React from "react"
import NextImage, { type ImageProps as NextImageProps } from "next/image"
import { ImageOffIcon } from "lucide-react"

import { AspectRatio } from "@/components/ui/aspect-ratio"
import { cn } from "@/lib/utils"

// Content is never wider than container-wrapper's max-w-7xl (80rem), so a
// full-width image never needs a bigger file than that. Pass a smaller
// `sizes` for images in a column or a grid.
const DEFAULT_SIZES = "(min-width: 80rem) 80rem, 100vw"

type ImageProps = Omit<
  NextImageProps,
  "fill" | "width" | "height" | "className" | "style" | "onError"
> & {
  /** Width ÷ height of the frame (16/9, 4/3, 1). The image fills it. */
  ratio?: number
  /** `cover` crops to fill the frame; `contain` shows the whole image. */
  fit?: "cover" | "contain"
  /** Rendered as a <figcaption>; the image is then wrapped in a <figure>. */
  caption?: React.ReactNode
  /** Layout only (width, margins). Applied to the outermost element. */
  className?: string
}

function srcKey(src: NextImageProps["src"]) {
  if (typeof src === "string") return src
  return "default" in src ? src.default.src : src.src
}

/**
 * next/image in a fixed-ratio frame, so the page never jumps while it loads.
 * The muted frame is the placeholder (pass `placeholder="blur"` for static
 * imports), and a broken URL shows a neutral icon instead of the browser's
 * broken-image glyph. `alt` is required: describe the image, or pass "" when
 * it's decorative.
 *
 * Remote URLs must be allowed in next.config.ts (`images.remotePatterns`).
 */
export function Image({
  ratio = 16 / 9,
  fit = "cover",
  caption,
  className,
  src,
  alt,
  sizes = DEFAULT_SIZES,
  ...props
}: ImageProps) {
  // Remember which src failed, so a new src gets a fresh attempt.
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const key = srcKey(src)

  const frame = (
    <AspectRatio
      data-slot="image"
      ratio={ratio}
      className={cn("overflow-hidden rounded-lg bg-muted", !caption && className)}
    >
      {failedSrc === key ? (
        <div
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          className="flex size-full items-center justify-center text-muted-foreground"
        >
          <ImageOffIcon className="size-6" />
        </div>
      ) : (
        <NextImage
          fill
          src={src}
          alt={alt}
          sizes={sizes}
          className={fit === "cover" ? "object-cover" : "object-contain"}
          onError={() => setFailedSrc(key)}
          {...props}
        />
      )}
    </AspectRatio>
  )

  if (!caption) return frame

  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      {frame}
      <figcaption className="text-xs/relaxed text-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  )
}
