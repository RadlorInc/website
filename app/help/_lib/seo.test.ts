// The help pages in search: the index rule, the title, the JSON-LD and the sitemap. Run: npm run test:3d
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Product } from './help.ts'
import { HELP_NOTE, helpDescription, helpJsonLd, helpRobots, helpSitemap, helpTitle, indexable, isoDuration, jsonLdText, task, videoDescription, videoJsonLd, videoPath, videoSlugs, videoTitle, howTo } from './seo.ts'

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
  // the product page is the overview; a video page is one question, so their titles never match
  assert.equal(helpTitle(published()), 'Whisker Litter-Robot 4 help: how to clean the curtain sensors')   // + 2nd task is over 70
  const short = published(); short.product_name = 'LR4'; short.brand_name = 'LR'   // name starts with the brand: no prefix
  assert.equal(helpTitle(short), 'LR4 help: how to clean the curtain sensors, change the drawer liner')
  const two = published(); two.product_name = 'R4'; two.brand_name = 'R'; two.videos[0].title = 'Clean the sensors'
  assert.equal(helpTitle(two), 'R4 help: how to clean the sensors, change the drawer liner')   // a 2nd task when it fits in 70
  const branded = published(); branded.product_name = 'Whisker Litter-Robot 4'   // the brand is not said twice
  assert.equal(helpTitle(branded), 'Whisker Litter-Robot 4 help: how to clean the curtain sensors')
  const p = published()
  assert.equal(videoTitle(p, p.videos[0]), 'How to clean the curtain sensors on the Whisker Litter-Robot 4')
  assert.notEqual(videoTitle(p, p.videos[0]), helpTitle(p))
  // a topic title does not read after "How to"
  assert.equal(videoTitle(p, { title: 'Pressure cooking' }), 'Whisker Litter-Robot 4: pressure cooking')
  assert.equal(videoTitle(p, { title: 'If the flame goes out' }), 'Whisker Litter-Robot 4: if the flame goes out')
  assert.equal(videoTitle(p, { title: 'Wi-Fi setup' }), 'Whisker Litter-Robot 4: Wi-Fi setup')
  assert.equal(howTo('Display codes and fixes'), 'Display codes and fixes')
  assert.equal(videoTitle(p, { title: 'Grind, dose, tamp and pull a shot' }), 'How to grind, dose, tamp and pull a shot on the Whisker Litter-Robot 4')
  assert.equal(howTo('Flush-mount DoorSense in the door frame'), 'How to flush-mount DoorSense in the door frame')
  assert.equal(videoTitle(p, { title: 'First use: water filter and flush' }), 'Whisker Litter-Robot 4: first use – water filter and flush')
  assert.equal(howTo('Fix common problems'), 'How to fix common problems')
  const vd = videoDescription(p, p.videos[0])
  assert.equal(vd, `3 short 3D steps: Part 1, part 2, part 3. ${HELP_NOTE}`)
  assert.notEqual(vd, videoDescription(p, p.videos[1]))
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

test('product page JSON-LD: an ItemList of the video pages, no VideoObject (each is on its own page)', () => {
  const ld = helpJsonLd(published(), SITE) as { '@context': string; '@graph': Record<string, unknown>[] }
  assert.equal(ld['@context'], 'https://schema.org')
  assert.equal(ld['@graph'].some(n => n['@type'] === 'VideoObject'), false)
  const list = ld['@graph'].find(n => n['@type'] === 'ItemList') as { itemListElement: { url: string; name: string }[] }
  assert.deepEqual(list.itemListElement.map(i => i.url), [
    'https://radlor.com/help/whisker/litter-robot-4/clean-the-curtain-sensors', 'https://radlor.com/help/whisker/litter-robot-4/change-the-drawer-liner'])
  assert.equal(list.itemListElement[0].name, 'How to clean the curtain sensors on the Whisker Litter-Robot 4')
  assert.equal(helpJsonLd({ ...published(), published: false }, SITE), null)
})

test('video page JSON-LD: one valid VideoObject and a 4-step BreadcrumbList, and claims no file', () => {
  const p = published()
  const ld = videoJsonLd(p, p.videos[0], 'clean-the-curtain-sensors', SITE) as { '@graph': Record<string, unknown>[] }
  const vids = ld['@graph'].filter(n => n['@type'] === 'VideoObject')
  assert.equal(vids.length, 1)
  const v = vids[0]
  const page = 'https://radlor.com/help/whisker/litter-robot-4/clean-the-curtain-sensors'
  // Google's required properties
  assert.equal(v.name, 'How to clean the curtain sensors on the Whisker Litter-Robot 4')
  assert.ok(Array.isArray(v.thumbnailUrl) && (v.thumbnailUrl as string[]).length > 0)
  for (const u of v.thumbnailUrl as string[]) assert.match(u, /^https:\/\/radlor\.com\/api\/help\/still\/[0-9a-f-]{36}$/)
  assert.match(String(v.uploadDate), /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
  assert.match(String(v.duration), /^PT(\d+M)?(\d+S)?$/)
  assert.ok(String(v.description).includes(HELP_NOTE))
  assert.equal(v.url, page)
  // no video file exists, so none is claimed; no YouTube twin for this one; no maker logo or brand node
  for (const k of ['contentUrl', 'embedUrl', 'sameAs', 'logo', 'brand', 'image']) assert.equal(k in v, false, k)
  // the 62 s video has key moments by the page's own deep link
  const clips = v.hasPart as Record<string, unknown>[]
  assert.deepEqual(clips.map(c => [c.startOffset, c.endOffset]), [[0, 20], [20, 40], [40, 63]])
  assert.ok(String(clips[1].url).startsWith(`${page}?part=`))
  assert.equal('hasPart' in (videoJsonLd(p, p.videos[1], 'change-the-drawer-liner', SITE) as { '@graph': Record<string, unknown>[] })['@graph'][0], false)   // 20 s: too short
  const crumbs = ld['@graph'].find(n => n['@type'] === 'BreadcrumbList') as { itemListElement: Record<string, unknown>[] }
  assert.deepEqual(crumbs.itemListElement.map(i => i.name), ['Help', 'Whisker', 'Whisker Litter-Robot 4', 'Clean the curtain sensors'])
  assert.equal(crumbs.itemListElement[3].item, page)
  assert.equal(videoJsonLd({ ...p, brand_slug: 'demo' }, p.videos[0], 'x', SITE), null)
})

test('video slugs: the task in URL words, a repeat gets -2', () => {
  assert.deepEqual(videoSlugs([{ title: 'Clean the curtain sensors' }, { title: 'How to set up Wi-Fi' }, { title: 'Clean the curtain sensors' }, { title: '¿¡' }]),
    ['clean-the-curtain-sensors', 'set-up-wi-fi', 'clean-the-curtain-sensors-2', 'video'])
  assert.equal(videoPath(published(), 'set-up-wi-fi'), '/help/whisker/litter-robot-4/set-up-wi-fi')
})

test('the JSON-LD text can not close its script tag', () => {
  const p = published(); p.product_name = 'X</script><script>alert(1)</script>'
  for (const ld of [helpJsonLd(p, SITE)!, videoJsonLd(p, p.videos[0], 'a', SITE)!]) {
    const t = jsonLdText(ld)
    assert.equal(t.includes('</'), false)
    assert.ok(t.includes('Whisker X\\u003c/script>'))
  }
})

test('the sitemap lists only indexable pages, on the canonical host, each product then its video pages', () => {
  const draft = { ...published(), product_slug: 'draft-one', published: false }
  const demo = { ...published(), brand_slug: 'demo' }
  const rows = helpSitemap([published(), draft, demo], SITE)
  assert.deepEqual(rows.map(r => r.url), ['https://radlor.com/help/whisker/litter-robot-4',
    'https://radlor.com/help/whisker/litter-robot-4/clean-the-curtain-sensors', 'https://radlor.com/help/whisker/litter-robot-4/change-the-drawer-liner'])
  assert.equal(rows[0].lastModified, '2026-12-12T10:00:00+00:00')
})

test('a video with a public YouTube twin names it in sameAs and embedUrl; the others do not', async () => {
  const { youtubeUrl } = await import('./youtube.ts')
  assert.equal(youtubeUrl('ipseal'), 'https://www.youtube.com/watch?v=WosXOaRIgsQ')
  assert.equal(youtubeUrl('nope'), null)
  assert.equal(youtubeUrl('constructor'), null)   // not an own key
  const p = published(); p.videos[0].model_id = 'ipseal'
  const v = (videoJsonLd(p, p.videos[0], 'a', SITE) as { '@graph': Record<string, unknown>[] })['@graph'][0]
  assert.equal(v.sameAs, 'https://www.youtube.com/watch?v=WosXOaRIgsQ')
  assert.equal(v.embedUrl, 'https://www.youtube.com/embed/WosXOaRIgsQ')
  assert.equal(v.contentUrl, undefined)
})
