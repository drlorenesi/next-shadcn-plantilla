import type { MetadataRoute } from "next"

/**
 * Internal app: no crawler may access anything. `*` already covers every
 * well-behaved bot. The AI crawlers are also named explicitly so the intent
 * is unambiguous to bots that only look for their own user agent.
 *
 * robots.txt is advisory. The X-Robots-Tag header (next.config.ts) and,
 * later, required login are what actually keep content out.
 * No sitemap on purpose.
 */
const aiCrawlers = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "Google-Extended",
  "Applebot-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", disallow: "/" },
      { userAgent: aiCrawlers, disallow: "/" },
    ],
  }
}
