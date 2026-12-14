# Session Handoff — Radlor website

> **Read [CLAUDE.md](CLAUDE.md) first.** It says where every fact lives and what the rules are.
> This file is only "where work left off". Keep it short — the product repo's handoff grew to 60 KB
> and is now a running cost on every session.
>
> ⚠️ **THIS FILE HIT 72 KB ON 2026-09-09 — bigger than the 60 KB it warns about — and was split the
> same day.** Eleven settled sections moved to [`docs/handoff-archive.md`](docs/handoff-archive.md),
> verbatim and nothing deleted; see *Archived* below. It is ~40 KB now. **Do not measure it from
> this sentence** — `du -h handoff.md` is one word longer and cannot go stale. When it creeps back
> up, split again by the same test: *does this section still change what anyone does next?*

> **SEO, 2026-12-12 (branch `fix/seo-canonical-host`, not merged when written).** As measured that day in Search Console:
> radlor.com/ is indexed and ranks 1–2 for "radlor"; no manual action, no security issue. The 10/13 in the bell are
> unread/total messages, mostly old. Code fix: `SITE_URL` no longer reads `VERCEL_PROJECT_PRODUCTION_URL` (radlor-site.vercel.app
> had named itself canonical), any host other than `SITE_HOST` gets `X-Robots-Tag: noindex`, and robots.txt disallows `/api/`.
> Re-check: `curl -sI https://radlor-site.vercel.app/ | grep -i x-robots` must show `noindex`.

> 🧭 **2026-11-23 — START HERE: where the 14–23 Nov sessions left off** (one long founder session and its side sessions).
> Written in the past tense on purpose: re-check anything here before you act on it.
> - **Merged on `main` by 23 Nov:** company home page with 3 products (#21, #24); the app named Radlic again (#22, #26;
>   also learn#489, internal#4); `/why-visual-learning` charts (#27); `check:migrations` owners (#25); the 3Dlor product:
>   sign-up, Stripe, rename to 3Dlor, Stripe gate, faster steps, shorter form (#23, #28–#31); "Start with 3Dlor" as the
>   one primary button in the header and home hero, and the home tabs in the order 3Dlor, Ask Radlor, Radlic (#34);
>   real photos instead of the generated drawings on every company page except `/radlic` (#35, #36; credits in
>   `docs/image-credits.md`, rules: no people, no hands, no logos, checked at full size, soft `.rl-photo` edges).
> - **#32 merged on 23 Nov** (simpler consent checkbox, feedback on every click, the customer comes back after payment,
>   a care-plan list on `/3dlor/signup`). ⚠️ That care-plan list describes the #33 help page (QR code, part search),
>   which is not live; change that text before sign-up opens if #33 is still not merged.
> - **Waiting for the founder:** #33 (3Dlor help page: live videos in the 3D player, part search). It needs a hand-run
>   migration on the shared Supabase project (3 tables, an anon read grant, a storage bucket) and adds the public route
>   `/help/<brand>/<product>`. Do not merge it or run its migration without the founder's word. learn#486 (old handoff,
>   stale since the rename went back) can be closed.
> - **Orphaned folder:** `w-site-home-order` (branch `preview/home-3dlor-first`) holds uncommitted work from a deleted
>   session. Its useful parts are now on `main` (home order via #34; this note and the 3Dlor row in CLAUDE.md). Its SVG
>   figures and image deletes are obsolete (real photos won), and the founder chose to keep the drawings on `/radlic`.
>   Do not push it; remove the folder once the founder agrees.
> - **Still open with the founder:** the 3Dlor prices and the steps to open sign-up (next note); which domain Radlic uses
>   (`radlic.com` is in `site.ts`); the #33 migration.
> - **Disk:** on 23 Nov the Mac was nearly full (383 MB free that day). Delete `node_modules` in old `w-site-*` worktrees first.

> 🔑 **2026-11-27 — 3Dlor sign-in (branch `preview/3dlor-signin`, a PR to `main`; not merged when written).** `/3dlor/signin`
> uses the same email code and cookie. A signed-out `/3dlor/account` goes there. A signed-in customer with any order goes
> from `/3dlor/signup` to the account page; `?edit=1` opens the unpaid order, `?new=1` an empty form only when nothing is
> unpaid. The account page lists all orders. `scripts/test-3dlor-flow.mjs` (local stack only) checks all of this.

> 🔎 **2026-11-23 — 3Dlor first (branch `preview/3dlor-first`).** Founder: the site is about 3Dlor and about learning
> anything by seeing, and must not look like school. 2026-11-24: the founder said the first version looked AI-generated.
> Home is now paper and stop motion: `components/visual/ManualScroll.tsx` (the scroll turns a written manual page into the
> product; frames in `public/stop/water-filter/`, text in `content/manual-demo.ts`) and a pile of sheets (`.pile`, CSS only).
> No drawn icons on the company pages. The paper ground is on every company page (`.rl-paper` in SiteChrome); the header stays dark for the
> wordmark. The school pictures and the math section of the research page are gone. `TAGLINE` and `VISION` are DRAFT.
> `/3dlor` is told as scenes too (`V3dStory.tsx`, `Scene.tsx`); About and Contact are sheet piles (`Pile.tsx`).
> Sign-up is five steps (product details come after payment) (`components/v3d/`); prices are the per-video rate card (DRAFT 2) in `plans.ts`, saved on the order as
> `build_price_cents` (no migration; `plan` is now the care tier). See it: `node scripts/demo-3dlor-signup.mjs`.
> After payment `/3dlor/account` shows a timeline (`_lib/track.ts`, worked out from rows) and lets the customer approve scripts
> and videos (`/api/3dlor/videos`). It needs the hand-run migration `20261124000000_v3d_videos.sql` (its header says how the
> founder uses it). ⚠️ Founder steps grow by one: apply it after the other two. The second half has no online payment yet.
> Movement is smooth now, not stepped; paper has a texture (`public/paper.webp`).
> `/why-visual-learning` is a scroll story (`WhyStory.tsx`, numbers read from `content/evidence.ts`). The demo everywhere is the water filter
> sample (, `public/stop/water-filter`, `content/manual-demo.ts`); stills of all 7 samples are in `public/stop/samples`, `content/samples.ts`; the videos come later.
> The 7 narrated samples are at `/samples` and `/samples/<id>` (one link per field; `content/samples.ts`, files in
> `public/samples`, 58 MB). They are also linked from home and `/3dlor`. `/writing` and `/data-and-safety` are Radlic's, in the footer. `/radlic` and `/askradlor` page code: not changed.

> 🧊 **2026-11-23 — 3Dlor sign-up code is merged; it was CLOSED on production that day** (PRs #23, #30, #31). Code:
> `/3dlor/signup`, `/3dlor/account`, `app/api/3dlor/`; prices only in `app/api/3dlor/_lib/plans.ts` (draft; read the
> file, not a copy here). Tests: `npm run test:3d`, `scripts/test-3dlor-flow.mjs` (local).
> To open it, the founder does these, in order, asking before each live step:
> 1. Confirm the prices in `plans.ts`.
> 2. Apply `20261122000000_v3d_orders.sql` then `20261123000000_v3d_topics_optional.sql` by hand on radlor-site (not `db push`).
> 3. Auth: allow sign-ups, paste `supabase/templates/3dlor-code.html` into "Magic Link" and "Confirm signup", set own SMTP.
> 4. Vercel env (Production): `V3D_SESSION_SECRET`, `STRIPE_SECRET_KEY` (live), `STRIPE_WEBHOOK_SECRET`, `SUPABASE_ANON_KEY`; redeploy.
> 5. Live Stripe: webhook `https://radlor.com/api/3dlor/webhook` (checkout.session.completed, checkout.session.async_payment_succeeded,
>    customer.subscription.updated, customer.subscription.deleted); save the live customer portal.
> 6. Vercel firewall: add a bypass rule for `/api/3dlor/webhook`.
> Until step 4, `configured()` is false and the pages say "not open yet". Whether steps 2–6 ran is not recorded here;
> `npm run check:migrations` and the live `/3dlor/signup` page tell you.

> 📊 **2026-11-22 — `/why-visual-learning` charts.** Each finding now picks a chart by the shape of its fact
> (`Viz` kinds in `content/evidence.ts`: scale, rings, tally, columns, cut, waffles, stat, dots), drawn in
> `components/visual/Viz.tsx` with no library. The wound-care waffle has a radio switch (CSS only, works without JS);
> numbers count up once (`CountUp.tsx`); marks grow on a CSS scroll timeline only when motion is allowed.
> `check:evidence` now checks EVERY `shown` value of every kind: it must be in the finding's text and equal its `value`.

> 🔄 **2026-09-19 — THE SITE WAS RE-READ AGAINST THE APP.** The app pivoted on 2026-09-13 (RadlorInc/learn):
> story chapters for ages 3–18, the placement check and the camera chapters are all HIDDEN; it now teaches
> **grades 3–8** in modules of one-idea lessons, with adaptive practice, parent-chosen lessons, child
> username logins, a parent PIN and teacher classes. Every product claim on `/`, `/adaptivelearn`,
> `/for-schools`, `/data-and-safety`, `/about`, `/contact`, the root description and `llms.txt` was
> rewritten from the app's `release` branch **as read 2026-09-19 (sw v205)** — each file's header comment
> names its sources in the app. ⚠️ **Nothing gates this.** When the app ships a feature, these pages are
> stale until somebody re-reads them; `curl -s https://adaptivelearn.radlor.com/sw.js | head -1` tells you
> whether the app has moved past v205.
> - **Kept on the founder's call (2026-09-19): the waitlist stays the CTA** — even though the app's own
>   landing now says "Sign up free". `llms.txt` no longer claims the app is "NOT open for signup".
> - ⚠️ **The waitlist form asks for a GRADE (3–8) since commit "waitlist asks for a grade" — and it needs
>   two hand-applied migrations IN ORDER:** `20260919000000_waitlist_grade.sql` (add `grade`, anon INSERT
>   on it) → deploy → `20260919000100_waitlist_revoke_age_band.sql`. Whether they have run is NOT
>   recorded here on purpose — run `npm run check:waitlist-rls`: the anon POST (with `grade`) is red
>   until step 1, and "INSERT naming `age_band`" is red until step 2. `age_band` keeps the old answers.
> - Figures dropped as describing the old app: `fig-stages`, `fig-gestures`, `fig-ages`, `fig-roster`,
>   `fig-camera`, `fig-store` (four cards = the old four stored items). Files left in `public/`.
> - The two dated posts about the placement check and the camera were left as they are — dated writing.
>   **2026-09-30:** the gap post was rewritten (`updated` set): the placement check is described as removed
>   and why, and the post now names only what the app does (stuck report, any-grade topics, spaced review).
>   Its teenage examples became a seventh-grader (title too; slug unchanged). The camera post was rewritten
>   the same day: camera chapters removed; the claim is now `Permissions-Policy: camera=()` plus the CSP,
>   both asserted by the app's `src/__tests__/cspHeader.test.ts`. The hidden `_pricing` feature list
>   lost "Placement check", "Camera chapters" and "Ages 3–18".


## 3Dlor help numbers: /3dlor/stats (2026-12-14, branch `feat/help-stats`)

- `/3dlor/stats`: views, plays, finished, finish %, skips and replays for 7 and 30 days; per product and video, the most
  replayed and the most skipped step, and views per day. "Export CSV" = `/3dlor/stats/csv?d=7|30|90`.
- Who sees it: a 3Dlor sign-in (`/3dlor/signin`, email code) whose email is in `HELP_STATS_EMAILS` (comma list; default
  `admin@radlor.com`). Everyone else gets a 404. noindex, not in `PAGES` or the sitemap. Reads use the service key on the server.
- Demo products (`brand_slug` demo / test) are not counted on the page.
- 14 Dec, later (branch `fix/help-video-views`): the founder saw 4 "views" for one watch (play, pause, Explore, a timeline
  drag). Now `components/help/counter.ts` decides every count (unit tests `counter.test.ts`): `start` = one video view
  per page load, `end` = the whole video played to its end, a step counts only after 2 s of real playback, a timeline
  drag counts nothing by itself. Migration `20261214000000_v3d_help_counts_views.sql` adds the two kinds (applied by hand).
  The dashboard columns: Video views, Videos finished, Video finish %, Step plays, Steps finished, Step finish %, Skips,
  Step replays.
- Player fix in the same PR: a whole-video play (no step chosen, the normal case on a video page) counted nothing before.
  Now each step the film moves into counts as `play`/`replay`, and as `done` when the film runs through its end.
- No page-view analytics was added: `/privacy` and the Terms say "no analytics" and `check:site-claims` gates it.
  Page views and clicks from Google come from Search Console.

## 3Dlor help pages in Google (2026-12-12, branch `feat/help-pages-indexed`, not merged when written)

- **Index rule:** `indexable()` in `app/help/_lib/seo.ts` (its header comment is the source). A product page is indexed
  only when `published = true`, neither slug is or starts with a test word (`demo`, `test`, `sample`, `example`,
  `draft`, `preview`, `placeholder`), every video has a voice file and every video has a still. Every other page keeps
  `noindex, nofollow` and stays out of the sitemap. On 12 Dec only brand `demo` was live, so the merge indexed nothing.
- **Pieces:** metadata "<Product>: how to <task>", the visible note "Our own sample. Not the maker’s official
  instructions.", JSON-LD (`VideoObject` per video with Clips by `?part=`, `BreadcrumbList`; no `contentUrl` or
  `embedUrl`, because no video file or separate player URL exists), sitemap rows from `listPublished()`, and
  `Allow: /api/help/still/` in robots.txt (the thumbnails). The brand hub `/help/<brand>` stays `noindex`.
- `scripts/help-upload.mjs` refuses a folder whose `help.json` has `placeholder_voice` (export `--placeholder-preview`).
- No Google Indexing API (Google allows it only for job postings and livestreams). Tests: `npm run test:3d` (`seo.test.ts`).

## 3Dlor help pages: live 3D player (2026-12-07; LIVE on radlor.com since 2026-12-07, PRs #33 and #44 merged)

- **Live state (7 Dec, evening):** migrations applied by hand on production and checked; the 7 samples are published as
  brand `demo` (hub https://radlor.com/help/demo, from PR #44: `app/help/[brand]/page.tsx`, `getBrand()` in
  `app/help/_lib/data.ts`, the `.wall` cards; product pages link back with "← All <brand> products"). Site gates
  `check:site-claims` and `check:headers` passed on production after both merges.
- ⚠️ **A new upload of a published product** deletes and re-creates its videos, so for about 1 minute (the page
  cache) the page points at the old ids and shows no 3D. Fix later: insert the new videos first, then delete the old.
- **Step counts ON (7 Dec, founder's call, before the lawyer):** `HELP_COUNTS=1` on both Vercel projects (production);
  verified on radlor.com (play / done / replay saved, no cookie, `check:site-claims` passes with its new disclosure check).
- ⚠️ **First production build after the #33 merge failed** (Turbopack font cache, see `CLAUDE.md`); a redeploy fixed it.

Founder, 7 Dec: the help page plays the real 3Dlor film live in 3D on every phone (no MP4 stored), with tap-to-step,
"Explore in 3D" and step counts. The 23 Nov page expected a player (`core.js`, `run.js`, `M3`) that never existed;
this replaces it with the film engine of the samples (`video_ads/product-3d-test/samples/_shared/engine.js`).
- **Make a product folder:** `node video_ads/product-3d-test/samples/_shared/help-export.mjs <sample dir> <out dir> [brand_slug brand_name product_slug product_name]`
  → `help.json`, `script.json` (one step per part), `voice.m4a` (from `mix.wav`), step stills, `engine/<model>.js` (the whole
  film in one minified file, ~940 KB, ~330 KB gzip, no comments). Then `scripts/help-upload.mjs <out dir>` as before.
- **Player:** `components/help/film.ts` loads the film in a same-origin `srcdoc` frame (fixed 1920×1080, or 1080×1920 under
  640 px) scaled to the box; the page's voice clock calls `SIM.render(t)` each frame. The film shows its own captions and
  labels; the caption box below shows only with still pictures.
- **Tiers:** `high` (2 sub-frames, 4 shadow lights), `mid` (1, key shadow), `low` (smaller shadows, no MSAA), `min` (no
  shadows), then still pictures. Start: `firstTier()` (≤3 GB or ≤4 cores → low; touch → mid; else high); no float
  blending → never `high`.
- **Sharpness control (`sharpness()` in `film.ts`):** every 1.5 s, middle frame time ≤ 19 ms → 10% more pixels (up to
  every pixel, density counted up to 3×); > 24 ms → 15% fewer, then the next tier down, then still pictures. A level that
  was too slow becomes the ceiling. Measured 7 Dec: phone size, CPU 6× slower, it climbs to 996 × 1771 at 60 fps.
- **Paused frame:** on pause (and 0.3 s after an explore turn) the frame is drawn again with 16 light passes at every
  pixel, with the tier's own lights (turning extra shadow lights on at run time left dark smears: do not). Measured 7 Dec (kitchen, Playwright, phone
  size): real GPU, CPU 6× slower: high 30 fps, mid/low 60 fps; software GPU (worst case): min 29 fps, low 12 fps.
  Not measured on a real phone yet: do that first on a cheap Android and an old iPhone.
- **Engine change is safe for video renders:** every new knob defaults to the old value; old vs new frames at t = 3, 22, 50 s
  are pixel-identical (PSNR inf).
- **Explore in 3D:** pauses, hides the film's overlay; drag / arrow keys turn, wheel / pinch / + − zoom, Escape goes back.
- **Step counts (OFF):** `/api/help/event` + table `v3d_help_counts` + `v3d_help_count()` (migration
  `20261207000000_v3d_help_counts.sql`, apply by hand). Play, replay, skip (left before half), done; per part per day; no
  cookie, ID or IP. ⚠️ Switch `HELP_COUNTS=1` stays OFF in production: `/privacy` and the Terms §3 say "no analytics", and
  the Terms are lawyer-reviewed (`DRAFT` in `content/legal.ts`). Founder + lawyer must approve new wording first. Draft:
  "On 3Dlor help pages the page counts how often each step of a video is played, replayed, skipped or finished. It sends
  only the step and what happened. No cookie, no ID and no address is stored." Read the counts with the SQL at the end
  of the migration.
- **Checks run 7 Dec:** `npm run test:3d` (36 pass), `npm run test:help-rls` (pass, counts table included), `npm run build`,
  attacks on `/api/help/event` and `/api/help/engine` (bad JSON, 5 KB body, unknown part, bad kind, SQL in the id, GET,
  `../`, `core`, a model of no published video, Set-Cookie: all held, 0 counts added).
- **End-to-end test:** `npm run test:help-e2e` (17 checks: phone + desktop search, a step plays and stops at its end,
  Replay, Explore keys, Pictures only, no console errors; no WebGL → stills; no JavaScript → server search; counts).
  Needs a local database (it refuses any other) and a product uploaded as `demo/kitchen`; Playwright from the `playwright`
  package or `PLAYWRIGHT=<path to index.mjs>`. All 17 passed on 7 Dec against `next start`.
- **All 7 samples (7 Dec):** exported with `help-export.mjs`; each passes `help-upload --check`, step times match the
  timeline, loads in ~1 s, 60 fps at CPU 6× slower, paused frame brightness within 3% of the MP4 frame.
- **Film file is sent gzipped** (941 → 330 KB) with `Vary: Accept-Encoding`; no ranges for it. Phone, cold cache:
  3G 1.6 Mbps → page 1.1 s, first 3D frame 2.4 s after the tap, sound 4.4 s; slow 4G → 0.5 / 1.1 / 2.1 s; 4G → 0.2 / 0.6 / 0.9 s.
  686 KB in all for the page + film + start of the voice.
- **Sound starts inside the tap** (iPhones play sound only from a tap): the voice plays at once, the step's still
  picture shows while the film loads, then the film joins at the voice's time. Lost WebGL context → still pictures.
- **Problem log:** `/api/help/log` writes `[help-player] <film-load|context-lost|too-slow|audio> model=<id> device=<family>`
  to the Vercel log (no database, cookie or ID; junk is dropped). Search the Vercel runtime logs for `help-player`.
- **e2e now 21 checks** (voice starts with the tap, lost 3D → stills); it runs without the autoplay flag, like a phone.
  `BROWSER=webkit|firefox` runs it in Safari's / Firefox's engine after `npx playwright install webkit firefox`
  (not installed on this Mac on 7 Dec, so not run). 1 of 5 runs showed one console error after the reload in the lost-3D
  check (not caught; looks like a request cut by the reload); 3 runs in a row after that were clean.
- **Shared engine file (7 Dec):** `help-export.mjs` builds all films of a product in one esbuild run with code
  splitting: each scene is `engine/<model>.js` (~25 KB, ~9 KB gzip) and the shared part is `engine/core<10 hex>.js`
  (~920 KB, ~320 KB gzip), named by its content and served with `immutable` (1 year). 3 videos: ~990 KB → ~350 KB.
  `help-upload` uploads the core files and fails if a film names one that is missing. A one-video product is still one file.
- **Paused frame fix:** setting the live quality back right after the 16-pass frame cleared the canvas (a resize wipes
  it), so paused frames could be empty. The live setting now comes back just before the next frame. e2e checks it.
- **The 1-in-5 console error:** a reload in the middle of the voice download (a cut request, net::ERR_ABORTED). A test
  artefact, not a player bug; the test now stops the voice before it reloads. e2e is 23 checks; 8 runs in a row clean.
- **Privacy text for step counts:** `HELP_COUNTS_TEXT` in `content/legal.ts`, shown on `/terms` §3 and `/privacy`
  (section `#help-pages`) only when `HELP_COUNTS=1`; the "no analytics" lines change to "no analytics service" then.
  Switch off = the lawyer-reviewed text word for word (checked by building both ways). ⚠️ The lawyer must approve the
  paragraph before the switch goes on in production; the static pages read the switch at build time, so redeploy after.
- **Phone frame limits (7 Dec, found on the founder's iPad):** an iPad held at 30 fps fell to stills under the old fixed
  rule. `sharpness()` now has no fixed rate: slow (< 25 fps) → it tries less work; if the next window is not ≥ 10% faster
  and the rate is ≥ 22 fps, it is the phone's own limit (Low Power Mode, battery saver, 24/30/48 Hz) → old setting back,
  that rate counts as normal. Under 11 fps: a tier down at once. 60 fps → sharpen; a held rate → sharpen only while the
  drawing is under a quarter of the frame. Tested: unit phone model (42 tests), e2e with rAF held at 24 and 30 Hz, a
  software-GPU phone (steps down to stills in ~18-27 s, voice goes on), CPU 6× (sharpens to every pixel at 60 fps).
- **Turning the phone** across 640 px reloads the film in the new layout at the same second. **30 video changes** in a
  row: one film, no lost 3D, no errors (e2e).
- **Tunnel test (7 Dec):** `next start` on :3032 + `ngrok http 3032` gave the founder an iPad link with no sign-in; the
  local database had all 7 samples + `acme/home-kit`. ngrok's free page asks once for "Visit Site".
- **Layout (7 Dec):** the page spans the screen (max 1760 px); the player is as wide as the screen allows but never
  taller than the screen less the title and controls (iPad landscape 96% of the width, was 62%). 9:16 under 640 px, else
  16:9 (9:16 on an upright iPad was tried: the model shows smaller, so no). Text stays at max-w-3xl; step lists in columns.
- **Look (7 Dec, founder):** the website's paper look (`.rl-paper` on `<main>`), Inter headings set like `/3dlor`, square
  black / outline buttons (`rl-cta`), the `.mv-film` frame, a round black play button, a "made with 3Dlor" footer. No
  site header on purpose (the brand's customers should not see our sign-up button): founder to decide.
- **Before going live:** apply both help migrations by hand, export + upload a product, test on 2 real phones, then publish.

## 3Dlor help pages (2026-11-23, branch `preview/3dlor-help-page`, not merged)

Founder: one public page per brand product at `/help/<brand>/<product>` (from the QR code on the box or manual), with
all its videos and a search that plays the exact part that answers a question. Founder's choice (option C): the page
plays the videos LIVE in the 3D player (no MP4 stored); an MP4 is rendered only when a brand asks for one.
- **Data:** `supabase/migrations/20261124000000_v3d_help.sql` (apply by hand, after the two `v3d_orders` files):
  `v3d_help_products` → `v3d_help_videos` (model id + step script + optional voice file) → `v3d_help_parts`
  (title, start/end seconds, keywords, optional still picture). Private bucket `v3d-help`. `npm run test:help-rls`
  re-checks the grants on a throwaway local database (Docker).
- **Page:** `app/help/[brand]/[product]/page.tsx` + `components/help/HelpPlayer.tsx`. Reads with the anon key (RLS shows
  published rows only; changes show within about a minute). Files come through `app/api/help/[kind]/[id]/route.ts`
  (voice with Range, still pictures, player files), so the browser talks only to radlor.com. Pages are `noindex`
  and not in `PAGES` or the sitemap.
- **Search:** `app/help/_lib/help.ts`, in the browser (no API call, no AI). Keyword 3, title 2, spoken text 1; small
  same-meaning list. Without JavaScript the form sends `?q=` and the same code runs on the server.
- **Weak phones:** data saver, 2G, ≤ 2 GB memory or no WebGL get the part's still picture + voice + captions; the 3D
  player itself draws fewer pixels when frames are slow. "Pictures only" button too.
- **Upload:** `node --env-file=.env.local scripts/help-upload.mjs <folder>` (format at the top of the file;
  `--check` uploads nothing). The player files come from the player's shipped copy (`ship-player.mjs --out`). A new
  product is a draft; `HELP_SHOW_DRAFTS=1` + `npm run dev` shows drafts locally; the founder sets `published = true`.
- **Not in v1:** turning/zooming the model by hand, a QR code maker, an admin upload page, a log of unanswered
  questions, embeddings search (needs a paid AI call per question: founder decision).

## Visual pass (2026-11-22, branch `preview/visual-pass`)

Founder: "too much text; make it visual and interactive". Client islands in `components/visual/`:
`ProductTabs` (home: 3 tabs, one demo video plays at a time, none with reduced motion), `StepScrubber`
(`/3d-videos`: slider + a button per step of the demo), `WordsVsPictures` (`/why-visual-learning`: the same 5
steps as words or as pictures). Server parts: `Icon` (Lucide paths, inline) and `Viz` (bar chart, big number, dots).
Findings in `content/evidence.ts` now carry `id`, `short`, `evidence` (a badge) and an optional `viz`; long text
and limits sit in a "Details and limits" toggle. `check:evidence` fails if a chart shows a value its finding does
not state. Chart colours `--viz-base` / `--viz-visual` pass the dataviz validator on the dark surface.
`/askradlor` no longer states a price or "Ages 13+" (founder rules of 2 and 9 Nov 2026).

## Three products, one idea (2026-11-22, branch `preview/three-products`)

Founder: Radlor is one company for visual learning and visual teaching, with three products. The home page now says
one thing ("When you can see it, you can understand it."), then shows Ask Radlor, Radlic and 3D Product Videos as
equal cards (who it is for, 4 benefits, one button), then three research findings, then the vision.
- **`/3d-videos`**: the third product, for product brands. Its "Sign up" goes to `/3d-videos/signup`, which a
  separate change builds (with the form and Stripe). No price on this page: the plans are draft. Never say how the
  videos are made ("our own 3D system"); no delivery-time promise; the "Honest limits" list stays.
- **`/why-visual-learning`**: the research page. All findings, limits and the 33 sources live in
  `content/evidence.ts`; the rules for a new row are at the top of that file. Each source was opened on 2026-11-22
  (mostly the abstract). `npm run check:evidence` fails on an uncited source, a finding with no limit, a myth number,
  or a content-rule break (how videos are made, an age label, a delivery promise, a price).
- `TAGLINE` is now "We make learning and teaching visual." The home cards write "Radlic" through a local constant;
  `APP_NAME` in `site.ts` changes back to Radlic in its own pull request, then that constant goes.
- A skip link and `id="main"` are in `SiteChrome`. `check:site-claims` now also reads the two new pages.

## askRadlor on the site (2026-10-22, branch `askradlor`, not pushed)

Founder: radlor.com shows both products. New `/askradlor` landing page (app's dark monochrome look; buttons go to
www.askradlor.com/signup and /explore), `PAGES` row, `ASK_*` in `site.ts`, home hero + stop 03 + a home section,
/about, root description and llms.txt name both. Tagline "child" → "learner". Every askRadlor claim is copied from the
app's own landing page (whiteboard-ai `main`, src/app/page.tsx), so re-read it when that page changes. ⚠️ Do NOT
mention the Radlic "Ask maths" add-on until it is live (legal gate). Left alone: `VISION` (founder's own words, still
says "children"). The home page already scrolls sideways at 360 px, and production does the same, so this branch did
not cause it.
Same day, second pass (founder: "Radlic dominates, askRadlor is nowhere"): the home page was rewritten as the COMPANY
page: vision hero, then the two products as equal cards, then "Why we build" (VISION plus four things both products
share), who it's for, writing and contact. The journey scroll and the Radlic facts band are gone (in git), and with
them the 360 px sideways scroll. Later the same day: the whole site is always the dark palette (no light theme),
the header has no button, "Who we build for" has no Partners, and the askRadlor demo is the founder's pick, the
heart conducting-system answer from Explore (silent screen recording; source URL in app/askradlor/page.tsx).
Then (founder: "the same thing repeats"): the header lists Writing, About and Contact only (both products are in
the footer and on the home cards), each product card is one link to its page, "Who we build for" is gone, and
/for-schools is HIDDEN like /pricing (folder `app/(site)/_for-schools/`; restore steps beside its row in site.ts).

## ⚠️ THIS REPOSITORY IS PUBLIC — 2026-08-31

`RadlorInc/website` is **public**. That was established on 2026-08-31, by accident, after a commit
had already been pushed to it. Assume every file here — this handoff included — is readable by
anyone, and has been all along.

**Do not write security findings, known-weakness notes or "not fixed" items in this repo.** One was
added and reverted the same day (see `git log` for the revert and read its message: the revert is
mitigation, not erasure — the section is still in history and this repo is public). Findings about
this site go in **`RadlorInc/video-reviewer`**, which is private, under `docs/`.

This is not a claim that anything here is sensitive. It is a claim that nobody had checked, and
that "no CI risk" and "safe to publish" are separate questions which have to be asked separately.

## ⚠️ DO NOT `supabase db push` FROM THIS REPO — 2026-08-31

The `ghuvnq` project now has a **partial migration history**, and this repo is on the wrong side of
it.

It had **no** history at all: `supabase/migrations/20260830000000_waitlist.sql` was applied by hand
in the SQL editor, so nothing was ever recorded. On 2026-08-31 a second tool
(`RadlorInc/video-reviewer`, private) added its own schema to the same project through the Supabase
MCP connector — and the connector **records** what it applies. So the history now contains three
migrations belonging to that repo and **not** this repo's waitlist migration.

**The practical consequence:** `supabase db push` from here would see `20260830000000_waitlist.sql`
as unapplied and try to run it against a database where `public.waitlist` already exists. That file
is written `create table if not exists` / `create extension if not exists`, so it would most likely
survive — but "most likely" is not a reason to run a migration over a live table, and the next file
added here may not be written so defensively.

**Apply schema changes to this project the same way they have always been applied: paste them into
the SQL editor.** If you ever do want `db push` to work from here, the fix is to backfill the
waitlist migration into `supabase_migrations.schema_migrations` first so the history matches
reality — a deliberate step, not something to discover mid-push.

Nothing in `public` was altered by the other tool: `waitlist` was checked before and after and was
byte-identical at the time — same 5 columns, same 4 constraints, RLS on, 0 policies, no grants,
0 rows.

⚠️ **THAT SENTENCE DESCRIBED 2026-08-31 AND IS NO LONGER THE TABLE'S STATE — corrected 2026-09-05.**
It now has **one policy** (`waitlist_anon_insert`), a **column-level INSERT grant** to `anon` on
`(email, age_band, source)`, and **one real signup row**. The change is
`20260901071510_waitlist_anon_narrow_insert.sql`. A frozen measurement written in the present tense
reads as a current fact for as long as nobody re-measures — which is the same failure as the
migration comment three paragraphs up, in a different file. `npm run check:waitlist-rls` is what
tells you the live posture; prefer running it to trusting this paragraph.

## ⚠️ A THIRD REASON THE SEPARATION QUESTION REOPENS — 2026-09-05

The standing note on this shared database lists two conditions that reopen the question of whether
`ghuvnq` should stay one project: **when `public.waitlist` gets rows** (it has one, since
2026-08-31), and **when the review schema holds money**.

There is now a third, and it is the only one that has already happened:

> **Three codebases write migrations to one database with no single source of truth, and one of
> those migrations has already gone missing.**

`radlor-site` (public), `RadlorInc/video-reviewer` (private) and hand-pasted SQL all apply schema
changes to `ghuvnq`. On 2026-09-01 the migration that took `service_role` out of this site's public
waitlist endpoint was applied directly and committed to **no repository at all**. For four days the
only copy of a security fix was a row in `supabase_migrations.schema_migrations` — in the database
it had already modified. The change existed, worked, and was unreproducible. A `db reset` would have
restored the previous migration's "deliberately no policies, do not add one" instruction and left
nothing to contradict it.

It was recovered on 2026-09-05 and is now
`supabase/migrations/20260901071510_waitlist_anon_narrow_insert.sql`.

**Not being fixed by reorganising today.** Rearranging three repositories around one database while
sessions are live is how work gets lost, and picking an owner now would be a guess. What has been
done instead is to make the specific failure detectable:

```
npm run check:migrations
```

Every ledger row must resolve to a file in this repo or to an explicitly **named** sibling repo —
enumerated version by version in `scripts/check-migration-provenance.mjs`, never pattern-matched,
because a regex over "looks like a review thing" would absorb the next orphan in silence. It
survives whatever ownership is chosen later, which is why it was worth more than choosing one now.

⚠️ **It needs the ledger, and the ledger is passed IN — `--ledger ledger.json`, exported by whoever
already holds credentials (the SQL editor, or a session with the Supabase MCP connector). No new
capability at all.** It exits **2**, never 0, when it cannot see the ledger.

Two other routes were costed and refused:

- **A Supabase Management API PAT** reaches the whole account — every project, including the app's
  production database with children's data — to check a list of filenames.
- **Exposing `supabase_migrations` over PostgREST.** ⚠️ An earlier version of this note called that
  "the smaller change" and **that was wrong** — corrected 2026-09-05 after measuring instead of
  assuming. The table is owned by `postgres` and granted to `postgres` alone, and **`service_role`
  does not have USAGE on the schema**, so exposure is not a config flag: it needs `GRANT USAGE` and
  `GRANT SELECT` to a *named role*, permanently, on the public REST surface. To `anon` or
  `authenticated` that publishes our schema-evolution history to anyone with the anon key; to
  `service_role` only it is denied to anon today, but this project has already been bitten by
  DEFAULT PRIVILEGES inherited across a restore silently reopening access nobody re-granted — so
  narrow today is not narrow permanently.

⚠️ **This repo has no CI**, so "run it automatically" is not one config line away: it would mean a
new workflow, plus a credential that can reach the ledger, plus the secret to hold it. That is a
real amount of new surface for an event that happens rarely and that one SQL export already answers.
Run it by hand at deploy time until that trade changes.

⚠️ **The canonical two-trigger note is not in this repo.** It appears to live in the private
`RadlorInc/video-reviewer` under `docs/`, which is not cloned on this machine — so this third
trigger has been written here, where the shared-database problem is already documented, and still
needs mirroring next to the other two.

## `/radlic`: a recording of the app, and the app's colours — 2026-10-05

Two PRs, both merged that day (state as measured 2026-10-05; check `origin/main`, not this paragraph):

- **#11** (merged by the founder): the hero demo plays a whole lesson (`b273152`), and a new section under the hero,
  **"What your child sees"** — `public/radlic-demo.mp4` (41 s, H.264, no audio, ~3.9 MB) + `public/radlic-demo-poster.jpg`,
  self-hosted because the CSP is `'self'`; `autoPlay muted loop playsInline controls`. The interactive demo is unchanged.
- **#12**: the page in the Radlic app's "Sky light · flat" palette — tokens at the top of `app/radlic/radlic.module.css`,
  scoped to `.page` (including the site-wide tokens the shared scroll components read), so the rest of radlor.com keeps
  its palette; noted at the end of `docs/brand-palette.md`. The chalkboard stays green with its wood frame, as in the app.
  The recording has a white frame and a blue rule because its opening is the same pale sky as the page.

Verified on production 2026-10-05: the heading and the video on `/radlic`, the new colours in its CSS, and
`npm run check:site-claims` exiting 0. ⚠️ **The recording shows the app as it was on 2026-10-05. Nothing gates it** — when
the app's screens change, it is stale until it is re-recorded. How, in the private `RadlorInc/radlor-internal`:
`content/motion/capture/radlic-demo.mjs` (records the app's dev server with every click logged) →
`content/motion/pieces/radlic-demo-16x9.html` (`node make.mjs …`) → re-encode for the web with `-an -crf 30` and replace
the two files in `public/`. `content/STATUS.md` there holds the details.

Two things learned the hard way that day:
- **Commits pushed after a PR is merged do not join it.** #11 was merged while two more commits were being pushed to its
  branch; they needed #12. Before pushing more to a PR branch, `gh pr view <n> --json state`.
- **Deploy state is readable without the Vercel connector:** `gh api repos/RadlorInc/website/deployments?sha=<sha>`, then
  `…/deployments/<id>/statuses` — `success` on the `Production` one means the deploy landed.

## Where it is right now

**Live at radlor.com**, as the Vercel project `website`, from `github.com/RadlorInc/website`.
Production tracks the tip of `main` — **do not pin a SHA here**, it is stale the next time anyone
pushes and this file has already cost one session by being believed when wrong. Check it instead:
`git log --oneline -1 origin/main`, then confirm production actually moved.

⚠️ **DO NOT TRUST THIS SECTION — RUN THE COMMAND.** One line, never stale, and it is the only
statement here that cannot rot:

```
git log --oneline origin/main..HEAD     # prints nothing when production is current
```

> **Why it is written as a command and not a count.** For most of 2026-09-09 this paragraph said
> the mascot-and-illustration layer was unpushed and radlor.com had no images on it. That was true
> when written and false by the end of the same session. Its first draft said "four commits" and
> was wrong within the minute, because the commit that wrote it made five. This file's two oldest
> failures are the same shape — it said "nothing is deployed" for ten days, then said "unpushed" an
> hour after the push. **A count is a measurement and goes stale; a command is a check and does
> not.** Leave the command; do not replace it with a number.

**Deployed and verified 2026-09-09**, in the Browser pane rather than by polling — the whole image
layer is live. Measured on production: 13 pages served (`/no-such-page` correctly 404), exactly one
`<h1>` and a canonical on every one, **37 illustrations across 11 pages**, all with `alt=""` and
hidden from assistive tech, 8/8 loading on `/adaptivelearn` with **zero third-party hosts**, no
cookie and empty storage, and **no horizontal overflow at 360 or 375 on any of the 13**.
`npm run check:site-claims` exits 0 against `https://radlor.com`.

⚠️ One measurement trap worth keeping: asserting `aria-hidden` **on the `<img>`** reports the
section icons as non-decorative and is wrong. `SectionIcon` puts it on the wrapper `<div>`, which
hides the whole subtree — correct, and sufficient. Assert
`alt === '' && (img.ariaHidden || img.closest('[aria-hidden="true"]'))`.

**Earlier, verified against production 2026-09-06**, in the Browser pane: `/terms` returns 200 with the
draft banner GONE and "Last updated: 6 September 2026" present, `[DATE]` and `[LAWYER REVIEW]` both
at zero occurrences, the footer link to `/terms` resolving from `/`, `/privacy` and `/waitlist`, and
`npm run check:site-claims` exiting 0 against `https://radlor.com` — no cookies, no analytics,
nothing off-origin. Earlier verifications confirmed `/pricing` serving `$7.99`, `/waitlist` and both
outcome pages at 200, JSON-LD carrying 8 offers all pointing at `radlor.com/waitlist`, and a
form-encoded POST with no JavaScript persisting a row to the `ghuvnq` Supabase project.

⚠️ **The waitlist is no longer empty — it holds one real signup, from 2026-08-31.** That matters
beyond bookkeeping: see the blast-radius note above.

> ⚠️ **A NOTE ON THE `curl` WARNING BELOW, WHICH I DISOBEYED AND GOT AWAY WITH.** Verifying the
> 2026-09-06 deploy I polled `https://radlor.com/terms` with `curl` — twenty attempts, fifteen
> seconds apart — and the challenge never armed; every response was a clean 200 or 404. **That is
> one run, not a refutation.** The warning stays exactly as written: a tripped challenge looks
> identical to a failed deploy, and the cost of being wrong is a wasted session while the deploy
> was fine all along. Recorded because a warning nobody can reproduce eventually gets deleted by
> somebody who assumes it was never true — this is the evidence that it is *sometimes* not armed,
> which is a different thing from being safe.

> ⚠️ **This section has been wrong twice, in opposite directions.** It said *"nothing is deployed
> and there is no GitHub repo"* for ten days after both became false, which cost a session. It was
> then rewritten to say the work was *unpushed* — and went stale again within the hour, when it
> was pushed. A handoff nobody updates is worse than no handoff, because it is believed.
> **If you change where something lives, change it here in the same commit.**

⚠️ **The Vercel connector cannot see this project.** Both this session and the last one called
`list_projects` on `kuwari84-2322's projects` and got back exactly one project — `adaptivelearn`,
linked to `RadlorInc/learn` — even though the dashboard shows `website` on the same account. So
the connector's grant is scoped to that one project. The practical cost: **a failed deploy cannot
be seen from here.** Nobody can read the build log, confirm a SHA, or notice a silent break — it
would only surface as "production did not change". Re-grant the Vercel connector access to the
`website` project.

⚠️ **UNTIL THEN, VERIFY A DEPLOY BY NAVIGATING A REAL BROWSER TO radlor.com. DO NOT POLL IT WITH
`curl`.** This instruction used to say "fetch radlor.com" and that is now wrong in a way that costs
a session: Vercel's Attack Challenge Mode is armed on this project, and a `curl` loop trips it
within a couple of minutes. Once tripped, **every** `curl` gets `HTTP 403` and a 34 KB
"Vercel Security Checkpoint" page instead of the site — which looks exactly like a failed deploy,
and is not one. Headless Chrome is challenged too, so it cannot verify production either.

**The tell is the response header `x-vercel-mitigated: challenge`** (alongside
`x-vercel-challenge-token`). If you see it, the deploy is fine and you are the bot. Stop polling
and open the page in the Browser pane, which clears the challenge transparently in one navigation
and can then read the live DOM — `document.querySelectorAll(...)` on the real page is a stronger
check than grepping HTML anyway. If you must know *when* a deploy lands, wait once and look once.

## Archived — settled history, moved 2026-09-09

These sections were finished and no longer change what anyone does next, so they live in
[`docs/handoff-archive.md`](docs/handoff-archive.md). **Nothing was deleted.** Go and read one when
you are about to touch the thing it describes:

- **The palette came off the logo (2026-08-29)**
- **The logo is now ON the site (2026-08-29)**
- **⚠️ `entry` RANGES WERE A BUG FOR THE WHOLE SCROLL LAYER — fixed 2026-08-31**
- **The motion layer**
- **Pricing and the waitlist — 2026-08-30**
- **The scroll-scrubbed hero — REMOVED, 2026-08-30**
- **The hero is a looping background video — 2026-08-30**
- **The four facts — 2026-08-30**
- **The Writing section on the home page**
- **Malaika's marketing notes — applied 2026-08-31**
- **The home hero**

⚠️ **Every load-bearing warning in them is also enforced in code** — that was checked before the
move, not assumed; the archive's header lists where each one lives. Apply the same check before
archiving anything else.

## ⚠️ THE WAITLIST IS THE ONLY DOOR — 2026-08-31

Everyone currently inside AdaptiveLearn is a **tester**. From today nothing on radlor.com lets a
visitor enter, sign in or create an account. The app stays up; this is a change to what the
marketing site OFFERS, not a shutdown.

**One clickable link to the app origin remains in the whole built site**, and it is deliberate:
`adaptivelearn.radlor.com/legal/privacy` on `/data-and-safety`. It is a document, not a door —
delete it and the page starts claiming a policy nobody can read.

Doors closed: the header CTA (now `/waitlist`, and it is on every page), the `/adaptivelearn`
hero, `/pricing`, the home hero, and `/contact`'s "Early access" reason, which offered an account
by email. `llms.txt` said the product was "available at" the app URL — an answer engine reading
that would send people to the door, so it now says it is not open for signup and names the
waitlist as the only way in.

⚠️ **`/privacy` names the app origin as text, not a link — a deviation from the brief, which had
it under KEEP.** The sentence is a fact and the page's argument needs it, so the words stayed; but
it was wrapped in an `<a>` to the app ROOT, whose homepage links straight to `/auth`. Naming
survives, the door does not. Revert to an anchor only if the app closes public signup.

⚠️ **`/for-schools` keeps its mailto and did NOT become the waitlist.** A school asking about
thirty children is a conversation, not a signup: the waitlist form collects an email and one
child age band, which is meaningless for a class, and the page already promises we set the first
class up personally. Sending a head of maths to a one-field consumer form would be a worse
experience AND a worse lead.

⚠️ **This repo cannot close the last door.** `adaptivelearn.radlor.com/auth` returns 200, the app's
own homepage links to it, and it carries no `noindex`. `robots.txt` has `Disallow: /auth`, which
is not the same thing: it stops a well-behaved crawler FETCHING the page but does not stop a human
who has the URL from creating an account, and a disallowed URL can still be indexed as a bare link.
Worse, the Disallow means Google cannot read a `noindex` if one is added — the two directives
cancel out. The fix is in `../milo-story-mode`: either close public signup, or drop the Disallow
and serve `noindex` on that route. Doing both in the wrong order achieves nothing.

## The image system — 2026-09-07

> **Superseded 2026-09-29 (founder):** the metallic robot and icon renders are gone from every page. The site is now
> flat 2D illustrations (`public/il-*.webp`, `about-*`, `journey-*`; index in `components/scroll/art.ts`) on four scroll
> styles the founder picked — pinned story, zoom, circle reveal, drawn path — in `components/scroll/Scroll.tsx`, with a
> page top in `PageHero.tsx`. One picture and one short line per point; `/data-and-safety` keeps its full wording under
> each "Read the details", and `/privacy`, `/terms` and the posts keep their text with a cover picture. Brief for new
> pictures (founder, 2026-09-29): no people or hands at all — objects that draw the section's words — generated on
> white with Nano Banana 2 and the white flood-filled out; no metallic look. `SectionIcon` and `MiloPanel` survive only for
> the hidden `/pricing` and `/waitlist/problem`. The rules below about black-ground renders apply only to those.

Until this landed the site had **no images beyond the hero video and the wordmark**. It now has 35,
governed by three components and two CSS rules. Read this before adding one.

**Every render is on a PURE BLACK ground and the site has a light theme (`#f5f8fc`)**, so a
black-backed image dropped on a page is a black rectangle. The wordmark has had this property since
2026-08-30 and the header already solved it — pin the surface dark in both themes and let the
artwork's black composite in:

- **`.rl-dark`** shares the `.rl-header` selector in `globals.css`. One palette block, two users; a
  third copy of those values is the drift this repo keeps writing rules about.
- **`.rl-onblack`** is `mix-blend-mode: screen`, and it is **arithmetic, not taste**. `#000` against
  the panel's `#070b11` looks identical in a swatch and does not on screen — the image's own box
  shows as a darker rectangle around the subject. `screen(base, 0) === base`, so black resolves to
  exactly the panel colour and the seam *cannot* exist. ⚠️ It only works on a dark ground; on a
  light surface `screen` drives everything white and the subject vanishes. Both rules are welded
  inside the components rather than left to a caller, for that reason.

**Three components, each answering a different question.** A fourth should have to argue for itself.

| | for |
|---|---|
| `MiloPanel` | a page's ONE mascot moment — dark band, mascot beside a line of copy |
| `SectionIcon` | what a section is *about* — a 40px chip above an `<h2>`: a lens, a key, a balance |
| `SectionFigure` | draws a specific sentence the copy already makes, with a `<figcaption>` |

⚠️ **THE MASCOT MUST NOT BECOME WALLPAPER.** "Images in every sub-section" read literally is a Milo
band under all 32 headings, which stops reading as a page and starts reading as a template. A
**section** gets a small object; a **page** gets at most one mascot.

⚠️ **NO ILLUSTRATION MAY INTRODUCE A CLAIM**, and a caption is the easiest place for one to slip in
because it reads as illustration rather than copy. Every caption restates a sentence from its own
section. `/data-and-safety`'s camera figure says what the camera section says and not one word more
— that is the paragraph a regulator reads.

⚠️ **THE CAPTION CARRIES THE INFORMATION; THE IMAGE IS DECORATIVE** (`alt=""` + `aria-hidden`) — the
pattern the difficulty-line figure already uses. A crawler, an answer engine and a screen reader all
read the caption; none can read a render. **`/privacy` and `/terms` get no illustrations at all:**
their value is being sober, and a picture beside *What we never store* costs more credibility than
it buys attention.

### What went wrong, so it is not rediscovered

- **Look at generated assets; never ship them straight.** Three of 11 mascot renders came back
  off-character — green eyes on a cyan spec, **legs** on a character specced as floating, a flat 2D
  envelope in a 3D render. The fix each time was **naming the constraint**, not restating the pose.
- **One was generated and thrown away.** The balance for *good at / not built for* came back
  **tilted**, cyan pan lower — reading as "more good than not", a claim that page does not make.
  Throwing an asset away is cheaper than a claim nobody agreed to.
- **A `<figure>` inside a `<p>` is invalid**; the browser silently auto-closes the paragraph. I
  shipped one and caught it in my own diff. Check: `figs.some(f => f.closest('p') !== null)`.
- **The Browser pane cannot exercise lazy loading** — hidden renderer, so IntersectionObserver never
  fires and below-the-fold `next/image` never loads, which looks exactly like a broken image. ⚠️ I
  called that a real bug once before proving otherwise. Verify with `fetch`, a fresh `Image()`, or
  `loading = 'eager'` plus a `src` re-assign.
- **Screenshots are unreliable at this pane size** — emulated viewport and pane scaling disagree, so
  a screenshot returns blank or scrolled elsewhere while the DOM is perfect. Numeric assertions are
  trustworthy; framing is not. To *see* the composite, reproduce it locally:
  `PIL.ImageChops.screen(Image.new(size, (7,11,17)), render)` is exactly `screen` over `.rl-dark`.
- **A detailed 3D render at 40px can be mush.** All 17 chips were composited at true display size
  and looked at before shipping. Do that again rather than assuming.

**Cost:** ~2 credits per image on Higgsfield, from the saved `radlor-milo-bot` reference so the
robot stays the same robot; ~40 credits for the whole set. ⚠️ **Video is a different order of
magnitude** — check the model's cost before starting one.

## What exists

**Eleven pages.** `PAGES` in `site.ts` is the list; header shows five, footer shows all.
`/terms` was the eleventh, added 2026-09-05. There is also `app/not-found.tsx`, which is not a
row in `PAGES` because it is not a URL anybody navigates to on purpose.

```
site.ts                    every shared fact + PAGES (the one page list) + company TODOs
app/layout.tsx             metadata + Organization/WebSite JSON-LD + header + footer
app/page.tsx               home — looping hero video, three fact links, "What is Radlor?",
                           what we believe, the product card, latest writing
app/adaptivelearn/         how a lesson works (6 steps), the practice-ladder line, what is
                           covered by grade (APP_GRADES in site.ts), 8 parent FAQs ·
                           SoftwareApplication (no offers) + FAQPage
app/_pricing/              HIDDEN 2026-09-10 (founder's call) — the underscore keeps Next from
                           routing it, so /pricing 404s and the row in PAGES is commented out,
                           which drops it from header, footer, sitemap and llms.txt too. The
                           page itself is unchanged: the price table generated from PRICING in
                           site.ts, what every plan includes, schools · SoftwareApplication +
                           Offers. Restore = rename the folder back, uncomment the PAGES row and
                           the BLURB line in app/llms.txt/route.ts, and re-add the links removed
                           from the home hero facts, /waitlist and the /adaptivelearn FAQ.
                           Since 2026-09-18 no page STATES a price either — the home price
                           fact, the /waitlist sentence, the /adaptivelearn cost FAQ + its
                           JSON-LD offers, and the /for-schools price wording are all gone.
                           PRICING in site.ts is kept for the hidden page and check:pricing.
app/waitlist/              the form (+ /thanks, /problem — static outcome pages, noindex)
app/api/waitlist/          Route Handler; the ONLY thing that talks to Supabase
app/for-schools/           classes by grade, student logins, locked class exercises + results,
                           good-at / not-built-for, 5 FAQs · FAQPage
app/data-and-safety/       what we store (7 rows), what we never store, who can access it,
                           deleting it, and what we have NOT finished
app/privacy/               this website only: no cookies, no analytics, no third parties
app/terms/                 the WEBSITE's Terms of Use — live and lawyer-reviewed since 2026-09-06.
                           NOT the app's Terms of Service, which are a different agreement on a
                           different origin. Body + the DRAFT mechanism live in content/legal.ts
app/not-found.tsx          the 404. Nav links built from HEADER, so a renamed page cannot leave a
                           dead link on the one page people reach when a link is already wrong
app/about/  app/contact/
app/writing/               index + [slug], markdown via `marked`, Article JSON-LD
app/robots.ts  app/sitemap.ts  app/llms.txt/route.ts  app/opengraph-image.tsx
components/scroll/         Scroll.tsx (the four scroll styles), PageHero.tsx, art.ts (every illustration)
components/                MiloPanel · SectionIcon — legacy, only /waitlist/problem and hidden /pricing; each
                           answers a different question. See "The image system" above.
content/posts.ts + content/posts/*.md    three posts
content/legal.ts           the Terms of Use body + DRAFT, PLACEHOLDERS and the module-scope guard
components/journey/        the home page's first screen (2026-09-25): Journey.tsx (the words, the stops, the scroll,
                           one 2D illustration per stop). Replaced the looping video hero; its three.js world went 2026-09-29.
public/milo-*.webp   (10)  the mascot, one pose per page
public/ico-*.webp    (17)  section chips, 256x256, shown at 40px
public/fig-*.webp     (8)  content figures, 900px wide
                           ⚠️ 35 images, 576 KB TOTAL as measured 2026-09-09. Re-measure with
                           `du -ch public/*.webp` rather than believing this number.
supabase/migrations/       20260830000000_waitlist (the table) + 20260901071510_waitlist_anon_
                           narrow_insert (recovered from production — read its header)
scripts/                   check-pricing · check-social · check-waitlist-rls ·
                           check-legal-draft · check-site-claims · check-migration-provenance ·
                           indexnow
```

**Six gates, all wired to `npm run check:*`.** Run them before pushing:

| | what it proves |
|---|---|
| `check:pricing` | every published pricing claim holds across all 4 plans |
| `check:social` | all 6 `sameAs` links land on a real Radlor profile |
| `check:waitlist-rls` | anon may INSERT exactly `(email, age_band, source)` and nothing else — no SELECT, no UPDATE, no DELETE, and it cannot dictate `id` or `created_at`. The last two probes are the only way to tell a column-scoped grant from a table-wide one |
| `check:legal-draft` | `/terms` does not misrepresent its own status, in either direction — and the dormant draft machinery is still wired |
| `check:site-claims` | the LIVE site matches what `/privacy` and `/terms` claim. Takes a base URL; run it against `http://localhost:3021` before a deploy and `https://radlor.com` after |
| `check:migrations` | every migration production has run exists as a file in a named repository. Needs `-- --ledger <export>`; see the third-reason section at the top |

⚠️ **THREE STATES, THREE EXIT CODES.** `check:site-claims` and `check:migrations` exit **2** for
"could not look", **1** for "looked and found a defect", **0** for "looked and it was clean". A
`2` is not a failure of the site; it means the check was blind and you have learned nothing. Do not
paper over it by treating non-zero as one thing.

## Decisions made, and why

- **Separate repo from the product** (`../milo-story-mode`), not a subfolder of it. The company site
  is the parent of the product, not a child of it — and practically, that repo's Vercel pipeline has
  broken silently more than once and must not be able to take radlor.com with it.
- ~~**No GitHub repo chosen yet.**~~ ⚠️ **This line was false for days and sat two screens below a
  section saying the repo is public.** The remote is `github.com/RadlorInc/website`, it is public,
  and production tracks its `main`. Kept struck through rather than deleted, as the example of what
  this file does when nobody updates it.
- **Next 16 + Tailwind 4**, same as the product, so there is one framework to know.
- **`/adaptivelearn`, not `/products/adaptivelearn`.** Shorter URL, one product, no folder needed
  until there are two.
- **`/writing`, not `/blog`.** Same content, less of a promise about frequency.
- **One dependency added: `marked`.** No CMS, no MDX, no component library, no analytics.
- **Ten marketing pages, then stop.** `/features`, `/faq`, `/team` and comparison pages were
  considered and refused: they would compete with pages that already exist. Everything after this
  should be an ARTICLE, not a marketing page — GEO comes from articles. ⚠️ `/terms` made it eleven
  rows in `PAGES` and does **not** break this rule: it is a legal document, not a page competing
  for a query, and it is `where: 'footer'` for that reason.
- **The website's Terms of Use are a separate agreement from the app's Terms of Service**, and the
  two must never be merged, cross-linked as equivalents, or have copy reused between them. One
  covers reading radlor.com; the other covers using Milo with a child's data inside it. Every
  placement of the `/terms` link carries a comment saying so, because "Terms" in a footer is exactly
  the link somebody later repoints at the wrong document.
- **The DRAFT mechanism stays wired even though it is switched off.** `DRAFT` is `false` since
  2026-09-06, so the banner block, `PLACEHOLDERS` and the module-scope guard are all dormant — which
  is precisely when somebody tidies them away as dead code. They are what makes the *next*
  unreviewed revision detectable, `check:legal-draft` fails if any of the four goes missing, and
  with `DRAFT` false the guard is live on every build: a new marker in reviewed terms breaks it.
- **Three image components and no fourth without an argument.** `MiloPanel` for a page's one mascot
  moment, `SectionIcon` for what a section is about, `SectionFigure` for drawing a sentence the copy
  already makes. This is not the start of a component library — CLAUDE.md says ship the small
  version, and each of these exists only to stop the same twenty lines being pasted onto eight
  pages. See "The image system".
- **A gate is not worth a capability more dangerous than what it detects.** `check:waitlist-rls`
  proves the anon grant is column-scoped by trying two INSERTs rather than by adding an `exec_sql`
  RPC to production; `check:migrations` takes its ledger as a file rather than a Management API
  token that reaches every project on the account, children's data included. The full rule is in
  the app repo's `CLAUDE.md` beside the other instrument rules.
- **`/privacy` and `/data-and-safety` are separate on purpose.** One is about this website (which
  collects nothing), one is about the product (which necessarily does). Merging them buries the
  interesting half.
- **No compliance badge anywhere.** `/data-and-safety` describes what we do and has a section
  headed *what we have not finished*, which states plainly that email-and-password signup is not a
  formal age-verification method. ⚠️ Do not "improve" this into a claim of COPPA compliance.

## Next steps, in order

⚠️ **Steps 2 and 3 of the old list are done and were still sitting here as "next".** "Deploy" was
listed as pending while the site had been live for days. **Cross a step off in the commit that
finishes it.**

0. ~~**Split this file.**~~ — **done 2026-09-09.** 72 KB → ~40 KB; eleven settled sections moved
   verbatim to [`docs/handoff-archive.md`](docs/handoff-archive.md), nothing deleted, and every one
   of their load-bearing warnings confirmed to be enforced in code *before* the move rather than
   after. ⚠️ **Run that check before archiving anything else** — a warning that lives only in prose,
   moved somewhere nobody reads, has been deleted in every way that matters.

1. ~~**Fill in `docs/brand-facts.md`**~~ — **done 2026-08-29, except the founder row.** `sameAs`
   carries six profiles and `npm run check:social` follows every one to a real Radlor profile;
   `FOUNDED_YEAR` is confirmed `2026`; `LOCATION` is the Delaware address and the `PostalAddress`
   block now renders. ⚠️ This item said `sameAs` "is currently empty" until 2026-08-29 — it had
   been filled on 2026-08-20 and this line was never updated. **Only `docs/brand-facts.md` is
   authoritative about which facts are open; this list drifts.** The one still open is *Founder /
   team*, which is a decision, not a lookup.
2. ~~**Deploy.**~~ — **done.** Live at radlor.com from `RadlorInc/website`, env vars set, waitlist
   writing to `ghuvnq`. The deployment notes that were here (never `NEXT_PUBLIC_` a Supabase var;
   the key must not be the product's `qaymxunzlarwusogwyak`, which holds children's data; env vars
   need a redeploy to take effect; Vercel Hobby will not host a private org-owned repo via the Git
   integration) are still true and now live in `.env.example` and `README.md`, which is where
   somebody setting up a second environment will look.
3. ~~**Look at the copy.**~~ — **done 2026-08-31/09-01**, against Malaika's document and her margin
   comments. See *Malaika's marketing notes* and *The home hero* in
   [`docs/handoff-archive.md`](docs/handoff-archive.md). **Still open:** the About page's *why we started* should be
   in the founder's voice rather than mine, and the product-card body still repeats what the section
   heading above it now says — one clause to cut, flagged to Rafi and awaiting his call.
4. **Write two or three more posts.** For GEO this is the whole game: answer engines cite articles,
   not homepages. Each post's `description` should state a finding a model can quote. Three exist.
5. ~~**Legal pages.**~~ — **done.** `/privacy` covers this website (which collects nothing) and
   `/data-and-safety` covers the product. The full legal policy stays on the product's own origin at
   `adaptivelearn.radlor.com/legal/privacy`.
6. **Re-grant the Vercel connector access to the `website` project.** Until that happens a failed
   deploy cannot be seen from here at all — see the warning at the top of this file.
7. ~~**Push the mascot commits.**~~ — **done 2026-09-09.** Pushed and deployed; verified on
   production in the Browser pane, not by polling. See *Where it is right now* for the numbers.
   ⚠️ The instruction that said to cross this off in the commit that finishes it was followed, and
   this line is what that looks like — the alternative is the "deploy" step that sat here as
   pending while the site had been live for days.
8. ~~**Legal review of `/terms`.**~~ — **done 2026-09-06**, confirmed by the founder as covering §11
   (Delaware governing law and courts) and §9 (the liability cap); Delaware stands as written.
   `DRAFT` is now `false` and the page is live, binding terms. ⚠️ **It goes back to `true` the moment
   the text changes in a way a lawyer has not seen** — that switch is not a one-way door.
9. **Make `check:migrations` runnable without a hand-exported ledger, or decide not to.**
   `supabase_migrations` is not exposed over PostgREST, and exposing it is **not** the cheap option
   it looks like: the table is granted to `postgres` alone and `service_role` has no USAGE on the
   schema, so it needs `GRANT USAGE` + `GRANT SELECT` to a *named* role, permanently, on the public
   REST surface. This repo has no CI either, so "run it automatically" means a new workflow, a
   credential that can reach the ledger, and a secret to hold it. Running it by hand at deploy time
   is the current answer and may stay the answer.
10. **Mirror the third blast-radius trigger into `RadlorInc/video-reviewer`.** The canonical
    two-trigger note lives in that repo under `docs/` and it is not cloned on this machine, so the
    third trigger — three codebases writing migrations to one database with no source of truth, one
    of which already went missing — is written here instead. It still needs to sit beside the other
    two.
11. **`/pricing` has icons but no figures, deliberately.** The price table *is* the content there and
    a figure would decorate rather than draw. Revisit only if the page grows an argument that a
    picture could carry.

## The one-shot check

Drive `preview_start` on the `radlor-site` config — port 3021, defined in **this repo's**
[`.claude/launch.json`](.claude/launch.json). The port itself lives in the `dev` script in
`package.json`, so `npm run dev` by hand lands on 3021 too. It used to be declared in the product
repo's launch file as well, same name and same port; the duplicate was removed 2026-08-29 because
one fact in two files is the thing CLAUDE.md forbids. Then in the page:

```js
// per-page SEO surface
for (const p of ['/', '/adaptivelearn', '/about', '/writing', '/contact']) {
  const d = new DOMParser().parseFromString(await (await fetch(p)).text(), 'text/html')
  console.log(p, d.title, d.querySelector('link[rel=canonical]')?.href,
    [...d.querySelectorAll('script[type="application/ld+json"]')]
      .flatMap(s => { const j = JSON.parse(s.textContent); return (j['@graph'] || [j]).map(n => n['@type']) }))
}
```

For overflow, the method that actually works is **headless Chrome over CDP**:
`Emulation.setDeviceMetricsOverride` at each width, then compare `document.documentElement`'s
`scrollWidth` with `innerWidth` on every path. The current sweep is 360 / 375 / 768 / 1280, and it
also asserts exactly one `<h1>` per page. Both the header nav and the footer link row have
overflowed at 360 once already, so re-run it after any layout change.

⚠️ **THE BROWSER PANE CANNOT MEASURE ANYTHING SCROLL-DRIVEN.** Its renderer runs hidden, so
`requestAnimationFrame` does not fire and `await`ing one hangs the call for 45 s. Scroll-driven
animation, video decode and anything else that needs a live compositor must be driven through
headless Chrome over CDP instead. The pane is still the right tool for reading a rendered DOM, for
screenshots, and for verifying production — it is the only client here that clears Vercel's bot
challenge.

⚠️ **AND A SCREENSHOT CATCHES WHAT A MEASUREMENT MISSES.** The hero contrast check passed the
mobile headline at 19:1 while a screenshot plainly showed the ring running through it, because the
check's boxes were viewport-relative and the hero starts 65 px below the header. Take both.
