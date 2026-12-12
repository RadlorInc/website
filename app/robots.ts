import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/site'

/**
 * The whole site is public and meant to be read — by search crawlers and by answer engines alike.
 *
 * ⚠️ THE `*` RULE DELIBERATELY INCLUDES THE AI CRAWLERS. DO NOT "HARDEN" THIS BY BLOCKING THEM.
 * Being cited by an answer engine is the entire GEO strategy, and these are the agents that decide
 * it: GPTBot / OAI-SearchBot / ChatGPT-User (OpenAI) · ClaudeBot / Claude-SearchBot (Anthropic) ·
 * PerplexityBot · Google-Extended (Gemini — a SEPARATE token from Googlebot, and opt-OUT only, so
 * silence here means allowed) · Applebot-Extended · CCBot (Common Crawl).
 *
 * Blocking them protects nothing a public marketing site has; it only removes Radlor from the
 * answers. If that ever becomes the wanted trade, add the disallows here and say so in
 * `docs/seo-geo-setup.md` §D3 — do not leave the two disagreeing.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    // `/api/` is endpoints, not pages: Google reported /api/3dlor/auth/start as "Blocked due to other 4xx" (2026-12-10).
    // `/api/help/still/` is the exception: the still pictures are the thumbnails in the help pages' VideoObject, and
    // Google indexes a video only when it can fetch its thumbnail. The longer (more specific) rule wins.
    rules: [{ userAgent: '*', allow: ['/', '/api/help/still/'], disallow: '/api/' }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
