import type { MetadataRoute } from 'next'
import { PAGES, SITE_URL } from '@/site'
import { SAMPLES, samplePath } from '@/content/samples'
import { posts } from '@/content/posts'
import { listPublished } from '@/app/help/_lib/data.ts'
import { helpSitemap } from '@/app/help/_lib/seo.ts'

/**
 * Built from `PAGES` and `posts`, so a new page cannot be added without appearing here. The 3Dlor help pages come from
 * the database: only the ones `indexable` in app/help/_lib/seo.ts allows. A failed read leaves them out, never the site.
 *
 * ⚠️ Rendered on every request, on purpose. With `revalidate = 3600` Vercel kept serving the copy made at build time
 * and never made a new one (12 Dec 2026: the sitemap was 5 hours old and had no help pages, though two had been
 * published). A newly published help page must be in the sitemap at once. The cost is one small database read per
 * sitemap request: `force-dynamic` also turns off the 60 s fetch cache of `anon` for this route.
 */
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const help = await listPublished().catch(() => [])
  return [
    ...PAGES.map(n => ({
      url: `${SITE_URL}${n.href === '/' ? '' : n.href}`,
      changeFrequency: 'monthly' as const,
      priority: n.href === '/' ? 1 : 0.8,
    })),
    ...SAMPLES.map(s => ({ url: `${SITE_URL}${samplePath(s.id)}`, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...posts.map(p => ({
      url: `${SITE_URL}/writing/${p.slug}`,
      lastModified: p.updated ?? p.date,
      changeFrequency: 'yearly' as const,
      priority: 0.6,
    })),
    ...helpSitemap(help, SITE_URL),
  ]
}
