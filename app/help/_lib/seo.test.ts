// The help pages in search: the index rule, the title, the JSON-LD and the sitemap. Run: npm run test:3d
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Product } from './help.ts'
import { HELP_NOTE, helpDescription, helpJsonLd, helpRobots, helpSitemap, helpTitle, indexable, isoDuration, jsonLdText, task, videoSlugs, watchJsonLd, watchPath, watchable } from './seo.ts'

const SITE = 'https://radlor.com'
const part = (id: string, start: number, end: number, still: string | null = `s/${id}.webp`) =>
  ({ id: `00000000-0000-4000-8000-00000000000${id}`, position: start, title: `Part ${id}`, start_s: start, end_s: end, keywords: [], still_path: still })
const published = (): Product => ({
  id: 'p', brand_slug: 'whisker', product_slug: 'litter-robot-4', brand_name: 'Whisker', product_name: 'Litter-Robot 4',
  published: true, created_at: '2026-12-12T10:00:00+00:00',
  videos: [
    { id: 'v1', position: 0, title: 'Clean the curtain sensors', model_id: 'lr4', duration_s: 62.4, audio_path: 'a/1.m4a', script: { steps: [] },
      parts: [part('1', 0, 20), part('2', 20, 40), part('3', 40, 62.4, null)] },
    { id: 'v2', position: 1, title: 'Change the drawer liner', model_id: 'lr4', duration_s: 20, audio_path: 'a/2.m4a', script: { steps: [] },
      parts: [part('4', 0, 20)] },
  ],
})

test('a published, finished page is indexable', () => {
  assert.equal(indexable(published()), true)
  assert.deepEqual(helpRobots(published()), { index: true, follow: true })
})

test('drafts, demo/test brands and unfinished pages stay noindex', () => {
  const cases: [string, (p: Product) => void][] = [
    ['draft', p => { p.published = false }],
    ['flag missing', p => { delete p.published }],
    ['brand demo', p => { p.brand_slug = 'demo' }],
    ['brand demo-kitchen', p => { p.brand_slug = 'demo-kitchen' }],
    ['product test-washer', p => { p.product_slug = 'test-washer' }],
    ['brand sample', p => { p.brand_slug = 'sample' }],
    ['no videos', p => { p.videos = [] }],
    ['a video without its voice', p => { p.videos[1].audio_path = null }],
    ['a video without a still', p => { p.videos[1].parts[0].still_path = null }],
  ]
  for (const [name, f] of cases) {
    const p = published(); f(p)
    assert.equal(indexable(p), false, name)
    assert.deepEqual(helpRobots(p), { index: false, follow: false }, name)
    assert.equal(helpJsonLd(p, SITE), null, name)
    assert.deepEqual(helpSitemap([p], SITE), [], name)
  }
  // a word that only starts like a reserved one is a real brand
  const p = published(); p.brand_slug = 'testo'
  assert.equal(indexable(p), true)
})

test('title and description use the owner’s search words', () => {
  assert.equal(task('Clean the curtain sensors'), 'clean the curtain sensors')
  assert.equal(task('How to Reset the lock'), 'reset the lock')
  assert.equal(task('Wi-Fi setup'), 'Wi-Fi setup')
  assert.equal(task('LED codes'), 'LED codes')
  assert.equal(helpTitle(published()), 'Whisker Litter-Robot 4: how to clean the curtain sensors')   // two tasks are over 65 chars
  const short = published(); short.product_name = 'LR4'; short.brand_name = 'LR'   // name starts with the brand: no prefix
  assert.equal(helpTitle(short), 'LR4: how to clean the curtain sensors and change the drawer liner')
  const branded = published(); branded.product_name = 'Whisker Litter-Robot 4'   // the brand is not said twice
  assert.equal(helpTitle(branded), 'Whisker Litter-Robot 4: how to clean the curtain sensors')
  const d = helpDescription(published())
  assert.ok(d.startsWith('How to clean the curtain sensors and change the drawer liner on the Whisker Litter-Robot 4.'))
  assert.ok(d.split('. ')[0].length < 155)
  assert.ok(d.endsWith(HELP_NOTE))
})

test('ISO durations', () => {
  assert.equal(isoDuration(62.4), 'PT1M2S')
  assert.equal(isoDuration(20), 'PT20S')
  assert.equal(isoDuration(120), 'PT2M')
})

test('the JSON-LD has a valid VideoObject per video and a BreadcrumbList, and claims no file', () => {
  const ld = helpJsonLd(published(), SITE) as { '@context': string; '@graph': Record<string, unknown>[] }
  assert.equal(ld['@context'], 'https://schema.org')
  const vids = ld['@graph'].filter(n => n['@type'] === 'VideoObject')
  assert.equal(vids.length, 2)
  for (const v of vids) {
    // Google's required properties
    assert.equal(typeof v.name, 'string')
    assert.ok(Array.isArray(v.thumbnailUrl) && (v.thumbnailUrl as string[]).length > 0)
    for (const u of v.thumbnailUrl as string[]) assert.match(u, /^https:\/\/radlor\.com\/api\/help\/still\/[0-9a-f-]{36}$/)
    assert.match(String(v.uploadDate), /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
    assert.match(String(v.duration), /^PT(\d+M)?(\d+S)?$/)
    assert.ok(String(v.description).includes(HELP_NOTE))
    assert.match(String(v.url), /^https:\/\/radlor\.com\/help\/whisker\/litter-robot-4/)
    // no video file exists, so none is claimed; no maker logo or brand node
    for (const k of ['contentUrl', 'embedUrl', 'logo', 'brand', 'image']) assert.equal(k in v, false, k)
  }
  assert.equal(vids[0].name, 'Whisker Litter-Robot 4: how to clean the curtain sensors')
  // the 62 s video has key moments by the page's own deep link; the 20 s one is too short for them
  const clips = vids[0].hasPart as Record<string, unknown>[]
  assert.equal(clips.length, 3)
  assert.deepEqual(clips.map(c => [c.startOffset, c.endOffset]), [[0, 20], [20, 40], [40, 63]])
  assert.match(String(clips[1].url), /\?part=[0-9a-f-]{36}$/)
  assert.equal('hasPart' in vids[1], false)
  const crumbs = ld['@graph'].find(n => n['@type'] === 'BreadcrumbList') as { itemListElement: Record<string, unknown>[] }
  assert.deepEqual(crumbs.itemListElement.map(i => i.position), [1, 2, 3])
  for (const i of crumbs.itemListElement) { assert.equal(typeof i.name, 'string'); assert.match(String(i.item), /^https:\/\/radlor\.com/) }
})

test('the JSON-LD text can not close its script tag', () => {
  const p = published(); p.product_name = 'X</script><script>alert(1)</script>'
  const t = jsonLdText(helpJsonLd(p, SITE)!)
  assert.equal(t.includes('</'), false)
  assert.equal((JSON.parse(t) as { '@graph': { name?: string }[] })['@graph'][0].name?.startsWith('Whisker X</script>'), true)
})

test('the sitemap lists only indexable pages, on the canonical host', () => {
  const draft = { ...published(), product_slug: 'draft-one', published: false }
  const demo = { ...published(), brand_slug: 'demo' }
  const rows = helpSitemap([published(), draft, demo], SITE)
  assert.deepEqual(rows.map(r => r.url), ['https://radlor.com/help/whisker/litter-robot-4'])
  assert.equal(rows[0].lastModified, '2026-12-12T10:00:00+00:00')
})

// ---------- watch pages (13 Dec 2026) ----------

const withMp4 = () => { const p = published(); p.videos[0].video_path = 'whisker/litter-robot-4/0-video.mp4'; p.videos[0].video_width = 1280; p.videos[0].video_height = 720; return p }

test('video slugs: the task in URL words, a repeat gets -2', () => {
  assert.deepEqual(videoSlugs([{ title: 'Clean the curtain sensors' }, { title: 'How to set up Wi-Fi' }, { title: 'Clean the curtain sensors' }, { title: '¿¡' }]),
    ['clean-the-curtain-sensors', 'set-up-wi-fi', 'clean-the-curtain-sensors-2', 'video'])
})

test('a watch page only for a video with its MP4, on an indexable product', () => {
  const p = withMp4()
  assert.equal(watchable(p, p.videos[0]), true)
  assert.equal(watchable(p, p.videos[1]), false)
  p.published = false
  assert.equal(watchable(p, p.videos[0]), false)
  assert.equal(watchJsonLd(p, p.videos[0], 'clean-the-curtain-sensors', SITE), null)
})

test('watch page JSON-LD: one VideoObject with contentUrl, clips at ?t=', () => {
  const p = withMp4()
  const ld = watchJsonLd(p, p.videos[0], 'clean-the-curtain-sensors', SITE) as { '@graph': Record<string, unknown>[] }
  const vids = ld['@graph'].filter(n => n['@type'] === 'VideoObject')
  assert.equal(vids.length, 1)
  const v = vids[0] as Record<string, unknown> & { hasPart: { url: string; startOffset: number }[] }
  const at = `${SITE}/help/whisker/litter-robot-4/clean-the-curtain-sensors`
  assert.equal(v.url, at)
  assert.equal(v.contentUrl, `${at}/video.mp4`)
  assert.equal(v.embedUrl, undefined)
  assert.equal(v.width, 1280)
  assert.ok(v.name && v.uploadDate && (v.thumbnailUrl as string[]).length)
  assert.deepEqual(v.hasPart.map(c => c.url), [`${at}?t=0`, `${at}?t=20`, `${at}?t=40`])
  assert.ok(String(v.description).includes(HELP_NOTE))
})

test('product page: a video with a watch page leaves its VideoObject there, listed in an ItemList', () => {
  const ld = helpJsonLd(withMp4(), SITE) as { '@graph': Record<string, unknown>[] }
  const vids = ld['@graph'].filter(n => n['@type'] === 'VideoObject')
  assert.equal(vids.length, 1)
  assert.equal(vids[0].contentUrl, undefined)
  const list = ld['@graph'].find(n => n['@type'] === 'ItemList') as { itemListElement: { url: string }[] }
  assert.deepEqual(list.itemListElement.map(i => i.url), [`${SITE}/help/whisker/litter-robot-4/clean-the-curtain-sensors`])
  // no MP4 anywhere: as before, no ItemList
  assert.equal((helpJsonLd(published(), SITE) as { '@graph': Record<string, unknown>[] })['@graph'].some(n => n['@type'] === 'ItemList'), false)
})

test('sitemap: the product page, then its watch pages', () => {
  const p = withMp4()
  assert.deepEqual(helpSitemap([p], SITE).map(r => r.url), [`${SITE}/help/whisker/litter-robot-4`, `${SITE}${watchPath(p, 'clean-the-curtain-sensors')}`])
})
