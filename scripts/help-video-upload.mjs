// Uploads the MP4 of each help video of one published or draft product, for its watch page
// /help/<brand>/<product>/<video> (Google video results; see "watch pages" in app/help/_lib/seo.ts).
//
//   node --env-file=.env.local scripts/help-video-upload.mjs <brand> <product> <mp4 folder> [--check]
//
// <mp4 folder> holds the rendered films as <model_id>-16x9.mp4 (the render names, e.g. ~/Radlor/review/mp4/bvclean-16x9.mp4;
// model_id is the video key in video_ads samples). Each one is re-encoded once for the web (H.264 1280x720, AAC, faststart,
// under 19.5 MB: the bucket limit is 20 MB) into <mp4 folder>/web/, checked against the video's length in the database
// (an MP4 of an older cut is refused), then uploaded to v3d-help/<brand>/<product>/<position>-video.mp4 and named in
// v3d_help_videos.video_path. --check does everything but the upload and the database write.
// A video without its MP4 is listed and left as it is (its page plays only in 3D). Needs ffmpeg and ffprobe.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MAX = 19.5 * 1024 * 1024
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', f], { encoding: 'utf8' }))

/** The web copy of one MP4 (made once, kept in web/): its path, size, length and frame size. */
export function webCopy(src, outDir) {
  fs.mkdirSync(outDir, { recursive: true })
  const out = path.join(outDir, path.basename(src).replace(/-16x9\.mp4$/, '-web.mp4'))
  if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) {
    for (const crf of [23, 26, 29, 32]) {
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-vf', 'scale=1280:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
        '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', `${out}.tmp.mp4`])
      if (fs.statSync(`${out}.tmp.mp4`).size <= MAX) break
    }
    fs.renameSync(`${out}.tmp.mp4`, out)
  }
  const info = probe(out), v = info.streams.find(s => s.codec_type === 'video')
  return { file: out, size: fs.statSync(out).size, duration: Number(info.format.duration), width: v.width, height: v.height,
    audio: info.streams.some(s => s.codec_type === 'audio') }
}

async function main() {
  const [brand, product, dir, flag] = process.argv.slice(2)
  if (!SLUG.test(brand ?? '') || !SLUG.test(product ?? '') || !dir) {
    console.error('usage: node --env-file=.env.local scripts/help-video-upload.mjs <brand> <product> <mp4 folder> [--check]'); process.exit(2)
  }
  const URL_ = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!URL_ || !KEY) { console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set'); process.exit(2) }
  const auth = { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}) }
  const rest = async (p, method = 'GET', body) => {
    const r = await fetch(`${URL_}/rest/v1/${p}`, { method, headers: { ...auth, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: body && JSON.stringify(body) })
    if (!r.ok) throw new Error(`${method} ${p}: ${r.status} ${await r.text()}`)
    const t = await r.text(); return t ? JSON.parse(t) : null
  }
  const [prod] = await rest(`v3d_help_products?select=id,published,v3d_help_videos(id,position,title,model_id,duration_s,video_path)&brand_slug=eq.${brand}&product_slug=eq.${product}`)
  if (!prod) { console.error(`✗ no product ${brand}/${product}`); process.exit(1) }
  const videos = prod.v3d_help_videos.sort((a, b) => a.position - b.position)
  const errs = [], todo = []
  for (const v of videos) {
    const src = path.join(dir, `${v.model_id}-16x9.mp4`)
    if (!fs.existsSync(src)) { console.log(`– ${v.position} ${v.model_id}: no ${path.basename(src)} (stays 3D only)`); continue }
    const w = webCopy(src, path.join(dir, 'web'))
    const at = `${v.position} ${v.model_id}`
    if (Math.abs(w.duration - Number(v.duration_s)) > 2) errs.push(`${at}: MP4 is ${w.duration.toFixed(1)} s, the page's video is ${Number(v.duration_s).toFixed(1)} s (an older cut?)`)
    if (!w.audio) errs.push(`${at}: MP4 has no sound`)
    if (w.size > MAX) errs.push(`${at}: web copy is ${(w.size / 1048576).toFixed(1)} MB, over 19.5 MB`)
    console.log(`✓ ${at}: ${(w.size / 1048576).toFixed(1)} MB, ${w.duration.toFixed(1)} s, ${w.width}x${w.height}`)
    todo.push({ v, w })
  }
  if (errs.length) { console.error(errs.map(e => `✗ ${e}`).join('\n')); process.exit(1) }
  if (flag === '--check') { console.log(`✓ ${todo.length} of ${videos.length} videos ready (check only, nothing uploaded)`); return }
  for (const { v, w } of todo) {
    const key = `${brand}/${product}/${v.position}-video.mp4`
    const r = await fetch(`${URL_}/storage/v1/object/v3d-help/${key}`, {
      method: 'POST', headers: { ...auth, 'Content-Type': 'video/mp4', 'x-upsert': 'true', 'Cache-Control': 'max-age=3600' }, body: fs.readFileSync(w.file),
    })
    if (!r.ok) throw new Error(`upload ${key}: ${r.status} ${await r.text()}`)
    await rest(`v3d_help_videos?id=eq.${v.id}`, 'PATCH', { video_path: key, video_width: w.width, video_height: w.height })
    console.log(`↑ ${key}`)
  }
  console.log(`✓ ${todo.length} MP4s uploaded. Published: ${prod.published ? 'YES, watch pages are live' : 'no (draft)'}`)
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(`✗ ${e.message}`); process.exit(1) })
