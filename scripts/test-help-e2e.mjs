// End-to-end test of a 3Dlor help page in a real browser, on a phone size and a desktop size.
//   node --env-file=.env.local scripts/test-help-e2e.mjs [base url] [brand/product]
// Default http://localhost:3032 and demo/kitchen (upload one with scripts/help-upload.mjs first). BROWSER=webkit|firefox
// runs it in Safari's or Firefox's engine (npx playwright install webkit firefox).
// It needs a local database: SUPABASE_URL must be on localhost (it reads the step counts). Playwright: the `playwright`
// package, or PLAYWRIGHT=<path to its index.mjs>.
import assert from 'node:assert/strict'

const BASE = process.argv[2] || 'http://localhost:3032', PAGE = process.argv[3] || 'demo/kitchen'
const URL_ = process.env.SUPABASE_URL ?? '', KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(URL_)) { console.error('SUPABASE_URL must be a local database'); process.exit(2) }
const db = async (q) => (await fetch(`${URL_}/rest/v1/${q}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })).json()

const results = []
async function check(name, fn) {
  try { await fn(); results.push(['✓', name]) } catch (e) { results.push(['✗', name, String(e.message).split('\n')[0]]) }
}
// no autoplay flag: like a phone, sound may start only from a tap
const NAME = process.env.BROWSER || 'chromium'
const pw = await import(process.env.PLAYWRIGHT || 'playwright')
const browser = await pw[NAME].launch(NAME === 'chromium' ? { args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : {})

for (const size of [{ name: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, { name: 'desktop', viewport: { width: 1280, height: 900 } }]) {
  const ctx = await browser.newContext(size)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()))
  const clock = async () => { const [a] = (await p.textContent('#player .tabular-nums'))?.split(' / ') ?? ['0:00']; const [m, s] = a.split(':'); return +m * 60 + +s }

  await check(`${size.name}: page, title and 7 steps`, async () => {
    await p.goto(`${BASE}/help/${PAGE}`)
    assert.match(await p.textContent('h1'), /help videos/)
    assert.equal(await p.locator('section[aria-label="All videos"] li a[href^="?part="]').count(), 7)
  })
  await check(`${size.name}: search finds the strainer step first`, async () => {
    await p.fill('#help-q', 'clean the strainer'); await p.click('form[role=search] button')
    await p.waitForSelector('section[aria-label="Search results"] li')
    assert.match(await p.locator('section[aria-label="Search results"] li').first().textContent(), /strainer/i)
  })
  await check(`${size.name}: a step plays in 3D and stops at its own end`, async () => {
    await p.locator('section[aria-label="Search results"] li a').first().click()
    await p.waitForFunction(() => document.querySelector('#player iframe'), null, { timeout: 30000 })
    await p.waitForFunction(() => [...document.querySelectorAll('#player button')].some(b => b.textContent === 'Pause'), null, { timeout: 30000 })
    await p.waitForFunction(() => [...document.querySelectorAll('#player button')].some(b => b.textContent === 'Play'), null, { timeout: 20000 })
    const t = await clock()
    assert.ok(t >= 18 && t <= 20, `stopped at ${t} s, the step ends at 19.7 s`)
  })
  await check(`${size.name}: the paused frame is drawn (not an empty canvas)`, async () => {
    await p.waitForTimeout(400)
    const spread = await p.evaluate(() => {
      const gl = document.querySelector('#player iframe').contentWindow.document.querySelector('canvas')
      const c = document.createElement('canvas'); c.width = 200; c.height = Math.round(200 * gl.height / gl.width)
      const x = c.getContext('2d'); x.drawImage(gl, 0, 0, c.width, c.height)
      const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0, s = 0, s2 = 0
      for (let i = 0; i < d.length; i += 4) { const y = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; s += y; s2 += y * y }
      return Math.sqrt(s2 / n - (s / n) ** 2)
    })
    assert.ok(spread > 8, `brightness spread ${spread.toFixed(1)}: the canvas looks empty`)
  })
  await check(`${size.name}: the voice starts with the tap`, async () => {
    assert.equal(await p.evaluate(() => document.querySelector('#player audio').played.length > 0), true)
  })
  await check(`${size.name}: Replay step starts the step again`, async () => {
    await p.getByRole('button', { name: /Replay step/ }).click()
    await p.waitForTimeout(1200)
    const t = await clock()
    assert.ok(t >= 13 && t <= 16, `clock ${t} s after replay, the step starts at 13.6 s`)
  })
  await check(`${size.name}: Explore in 3D takes keys and Escape goes back`, async () => {
    await p.waitForFunction(() => [...document.querySelectorAll('#player button')].some(b => b.textContent === 'Play'), null, { timeout: 20000 })
    await p.getByRole('button', { name: 'Explore in 3D' }).click()
    assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('role')), 'application')
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowUp', '+']) await p.keyboard.press(k)
    const view = await p.evaluate(() => document.querySelector('#player iframe').contentWindow.__VIEW)
    assert.ok(view.az > 0 && view.el > 0 && view.zoom < 1, JSON.stringify(view))
    await p.keyboard.press('Escape')
    await p.getByRole('button', { name: 'Explore in 3D' }).waitFor()
  })
  await check(`${size.name}: when the phone takes the 3D away, still pictures take over`, async () => {
    await p.evaluate(() => document.querySelector('#player iframe').contentWindow.document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await p.waitForSelector('#player img[src^="/api/help/still/"]', { timeout: 10000 })
    assert.equal(await p.locator('#player iframe').count(), 0)
    // stop the voice download first: a reload in the middle of it is a cut request (net::ERR_ABORTED), which Chrome
    // sometimes logs as a console error; that was the 1-in-5 failure of 7 Dec, a test artefact, not a player bug
    await p.evaluate(() => { const a = document.querySelector('#player audio'); a.pause(); a.removeAttribute('src'); a.load() })
    await p.reload()   // back to 3D for the next checks
    await p.locator('section[aria-label="All videos"] li a').nth(1).click()
    await p.waitForFunction(() => document.querySelector('#player iframe')?.contentWindow?.SIM?.ready, null, { timeout: 30000 })
    await p.waitForFunction(() => [...document.querySelectorAll('#player button')].some(b => b.textContent === 'Play'), null, { timeout: 20000 })
  })
  await check(`${size.name}: Pictures only shows the still picture and the captions`, async () => {
    await p.getByRole('button', { name: 'Pictures only' }).click()
    await p.waitForSelector('#player img[src^="/api/help/still/"]')
    assert.equal(await p.locator('#player iframe').count(), 0)
  })
  await check(`${size.name}: no errors in the console`, async () => { if (errors.length) console.error('CONSOLE:', JSON.stringify(errors)); assert.deepEqual(errors, [], JSON.stringify(errors).slice(0, 400)) })
  await ctx.close()
}

await check('no WebGL: the page plays still pictures', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })
  await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a) } })
  const p = await ctx.newPage()
  await p.goto(`${BASE}/help/${PAGE}`)
  await p.locator('section[aria-label="All videos"] li a').nth(2).click()
  await p.waitForSelector('#player img[src^="/api/help/still/"]', { timeout: 15000 })
  assert.equal(await p.locator('#player iframe').count(), 0)
  await ctx.close()
})
await check('the brand page lists the products and a card opens one', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage()
  const brand = PAGE.split('/')[0]
  await p.goto(`${BASE}/help/${brand}`)
  assert.ok(await p.locator('ul.wall li a').count() >= 1, 'no cards')
  await p.locator('ul.wall li a').first().click()
  await p.waitForURL(new RegExp(`/help/${brand}/[a-z0-9-]+$`))
  assert.equal(await p.locator('main a', { hasText: 'All' }).first().getAttribute('href'), `/help/${brand}`)
  assert.equal((await p.goto(`${BASE}/help/no-such-brand-x`)).status(), 404)
  await ctx.close()
})
await check('no JavaScript: the search still answers (server side)', async () => {
  const ctx = await browser.newContext({ javaScriptEnabled: false })
  const p = await ctx.newPage()
  await p.goto(`${BASE}/help/${PAGE}?q=silicone+plug`)
  assert.match(await p.locator('section[aria-label="Search results"] li').first().textContent(), /silicone/i)
  await ctx.close()
})
await check('step counts: play and done were saved (only when HELP_COUNTS=1)', async () => {
  const rows = await db('v3d_help_counts?select=kind,n')
  if (process.env.HELP_COUNTS !== '1') { assert.equal(rows.length, 0); return }
  const kinds = new Set(rows.map(r => r.kind))
  assert.ok(kinds.has('play') && kinds.has('done') && kinds.has('replay'), JSON.stringify(rows))
})
// a phone whose screen is held at 24 or 30 a second (Low Power Mode, battery saver): the player must stay in 3D
for (const hz of [24, 30]) await check(`a screen held at ${hz} Hz stays in 3D`, async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  await ctx.addInitScript((hz) => {
    const q = []; let on = false
    window.requestAnimationFrame = (f) => { q.push(f); if (!on) { on = true; setTimeout(function go() { const t = performance.now(), a = q.splice(0); a.forEach(g => g(t)); if (q.length) setTimeout(go, 1000 / hz); else on = false }, 1000 / hz) } return q.length }
    window.cancelAnimationFrame = () => {}
  }, hz)
  const p = await ctx.newPage()
  await p.goto(`${BASE}/help/${PAGE}`)
  await p.locator('section[aria-label="All videos"] li a').nth(1).click()
  await p.waitForFunction(() => document.querySelector('#player iframe')?.contentWindow?.SIM?.ready, null, { timeout: 30000 })
  await p.waitForTimeout(9000)
  assert.equal(await p.locator('#player iframe').count(), 1, 'fell to still pictures')
  await ctx.close()
})
await check('turning the phone loads the film in the new layout', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const p = await ctx.newPage()
  await p.goto(`${BASE}/help/${PAGE}`)
  await p.locator('section[aria-label="All videos"] li a').nth(1).click()
  await p.waitForFunction(() => document.querySelector('#player iframe')?.width === '1080' && document.querySelector('#player iframe').contentWindow?.SIM?.ready, null, { timeout: 30000 })
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForFunction(() => document.querySelector('#player iframe')?.width === '1920' && document.querySelector('#player iframe').contentWindow?.SIM?.ready, null, { timeout: 30000 })
  assert.equal(await p.locator('#player iframe').count(), 1)
  await ctx.close()
})
await check('30 video changes: still one 3D film, no lost 3D, no errors', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()))
  await p.goto(`${BASE}/help/${process.env.MULTI || 'acme/home-kit'}`)
  const n = await p.locator('section[aria-label="All videos"] article').count()
  assert.ok(n >= 2, 'needs a product with 2 or more videos (MULTI=brand/product)')
  for (let i = 0; i < 30; i++) {
    await p.locator('section[aria-label="All videos"] article').nth(i % n).locator('li a').nth(i % 3).click()
    await p.waitForFunction(() => document.querySelector('#player iframe')?.contentWindow?.SIM?.ready, null, { timeout: 30000 })
  }
  await p.waitForTimeout(1500)
  assert.equal(await p.locator('#player iframe').count(), 1)
  assert.equal(await p.locator('#player img[src^="/api/help/still/"]').count(), 0, 'fell to still pictures')
  assert.deepEqual(errs, [], JSON.stringify(errs).slice(0, 300))
  await ctx.close()
})
await browser.close()

console.log(`browser: ${NAME}`)
for (const r of results) console.log(r.join('  '))
const bad = results.filter(r => r[0] === '✗').length
console.log(bad ? `${bad} failed` : `all ${results.length} passed`)
process.exit(bad ? 1 : 0)
