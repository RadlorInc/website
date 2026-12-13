/**
 * Every fact about Radlor that more than one page needs, in ONE place.
 *
 * The app repo (`milo-story-mode`) learned this the hard way: the support address lived as a
 * literal in four files, so a brand change meant four edits and hoping none was missed. Anything
 * a crawler, a JSON-LD block and a footer all state goes here.
 */

/** The canonical host. `next.config.ts` sends `X-Robots-Tag: noindex` from every other host. */
export const SITE_HOST = 'radlor.com'

/**
 * The canonical public origin. `robots.ts`, `sitemap.ts` and `metadataBase` all read it.
 *
 * ⚠️ DO NOT DERIVE THIS FROM `VERCEL_PROJECT_PRODUCTION_URL`. Until 2026-12-12 it did, so the second Vercel project
 * (`radlor-site`) served a full copy of the site at radlor-site.vercel.app with every canonical, the sitemap and
 * robots.txt pointing at radlor-site.vercel.app: a duplicate site that told Google it was the original. Every deploy
 * of this repo, on any host, names radlor.com as the original.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? `https://${SITE_HOST}`

/**
 * The brand palette, read off the logo itself — `radlor_logo/Mark Full Color Light.png` and
 * `Mark Full Color Dark.png`. `docs/brand-palette.md` records which pixel each value came from
 * and every contrast ratio quoted below.
 *
 * ⚠️ SUPERSEDES the amber palette that lived here until 2026-08-29, which cited
 * `Radlor Brand Kit/Radlor-brand-guide.pdf` — a file that is not in this repo, that nobody on the
 * team can open, and whose Amber #E9A93A appears NOWHERE in the mark. When a written guide and the
 * actual logo disagree, the logo wins: it is the thing people see.
 *
 * ⚠️ THESE VALUES ARE READ FROM AN IMAGE — do not invent a shade. The routes that render images
 * (`app/icon.tsx`, `app/apple-icon.tsx`, both `opengraph-image.tsx`) run in Satori, which cannot
 * read a CSS custom property, so they import from HERE and `app/globals.css` declares the same
 * values as tokens. That is the one duplication, and it is deliberate: this file is the source and
 * the stylesheet is the copy. (Until 2026-08-29 those four routes imported nothing and carried a
 * THIRD palette in rust and cream — every favicon and every share card was off-brand, and nothing
 * caught it because nothing was importing this.)
 *
 * The rules that come with the palette, worth stating because a build cannot check them:
 * - **`cyan` is the light, never the structure.** In the mark it is the ring's core and the eyes —
 *   the only part that glows.
 * - **`cyan` is 1.4:1 on `paper`. It can NEVER be text on a light background,** and it is worse at
 *   this than the amber it replaces. Where the site wants light on a pale page it puts `cyan`
 *   BEHIND the words, not in them — which is what the mark does too: the ring is behind the head.
 * - **Text on a `cyan` surface is ALWAYS `ink`** (12.3:1). White on `cyan` is 1.4:1.
 * - `blue` is 5.2:1 on white and would just pass as text, but it is the identity colour and should
 *   stay free to be a graphic at full strength. `blueInk` is a darker stop of the same blue
 *   (6.2:1) and is what links and small accent text use.
 * - **On a dark ground the accent is `sky`, and text on it is `ink`, not white** — white on `sky`
 *   is 1.5:1, which is what the CTA shipped as until this palette landed.
 */
export const BRAND = {
  /** The ring's core and the robot's eyes. THE LIGHT — 1.4:1 on `paper`, so never text. */
  cyan: '#00E5FF',
  /** The ring's outer edge and the collar. The identity colour, for graphics. */
  blue: '#0061F3',
  /** A darker stop of the same blue, dark enough to be TEXT on `paper` (6.2:1). */
  blueInk: '#0B57C7',
  /** The deep end of the ring's gradient · structure. */
  deep: '#062A6B',
  /** Body copy on a light background (6.1:1). */
  slate: '#4E6076',
  /** Text. The visor. */
  ink: '#0A1119',
  /** Background. The mark's light ground, cooled toward its blue. */
  paper: '#F5F8FC',
  /** The light lifted for DARK grounds — the accent there (13.0:1). Text on it is `ink`. */
  sky: '#7ADFFF',
  /** The muted end used ON dark backgrounds (10.9:1). */
  mist: '#B3C2D3',
} as const

export const COMPANY = 'Radlor'
/** 2026-11-23 (founder: the site is 3Dlor's, and must not read like school): was "We make learning and teaching visual." */
/** 2026-11-22 (founder: one company, three products, one purpose: visual learning and visual teaching). It was
 *  "Learning software that adapts to the learner in front of it." while the company had only learning apps. */
export const TAGLINE = 'See how it works.'

/**
 * The company belief, in the founder's own words (2026-08-20; "children/child" became "every learner" on 2026-10-22
 * when askRadlor, for ages 13+, joined Radlic — founder approved the wording). Distinct from TAGLINE: the tagline
 * is what the PRODUCT does, this is why we build it at all. Both are stated on `/about` and in
 * `llms.txt`, from here, so the two surfaces cannot drift apart.
 */
// 2026-11-23: the education sentence ("Education technology. We build learning products; the treasure is already inside
// every learner, we just light it up.") left the site with the 3Dlor-first change. DRAFT until the founder approves it.
export const VISION =
  'Anyone can understand how a thing works when they can see inside it. So we show it.'
export const SUPPORT_EMAIL = 'support@radlor.com'
/** Toll-free support line (founder, 2026-10-14). `SUPPORT_TEL` is the same number for `tel:` links. */
export const SUPPORT_PHONE = '1-888-812-9373'
export const SUPPORT_TEL = '+18888129373'

/** The live product. Its own origin — a separate Vercel project, deployed from the app repo. Called AdaptiveLearn at
 *  adaptivelearn.radlor.com until 2026-09-24 (RENAME-MANUAL §D in the app repo); its landing page is `/radlic` here. */
export const APP_URL = 'https://radlic.com'
/** The name is Radlic again (founder, 2026-11-22; it was "Radlor" from 2026-11-14). The app is at radlic.com again (founder, 2026-11-22);
 *  app.radlor.com (its address 2026-11-14 to 2026-11-22) redirects there. */
export const APP_NAME = 'Radlic'

/**
 * The second product (2026-10-22): ask any question, the answer plays as a voiced whiteboard lesson drawn live.
 * Its own repo (`../whiteboard-ai/app`) and Vercel project; its landing page is `/askradlor` here. For anyone, not
 * only children. ⚠️ Its Radlic "Ask maths" add-on is OFF pending legal sign-off — no page here may mention it yet.
 */
// www is canonical: the bare domain 308s there (measured 2026-10-22).
export const ASK_URL = 'https://www.askradlor.com'
export const ASK_NAME = 'Ask Radlor'   // two words since the app's rename (whiteboard-ai#50, 23 Oct 2026)
/** Public videos, no sign-in needed (`/explore` in the app). */
export const ASK_EXPLORE_URL = `${ASK_URL}/explore`
/** Its JSON-LD id. The app does not emit one yet; if it ever does, it should use this same string (see APP_ID). */
export const ASK_ID = `${ASK_URL}/#app`

/**
 * The third product (2026-11-22): 3D how-to, setup and support video libraries for product brands, so that their
 * customers understand the product. A service, not an app. Its page is `/3dlor` here; the sign-up, the form and
 * the payment live under `/3dlor/signup` (built in a separate change, so this repo only links to it).
 * ⚠️ Never say how the videos are made: the wording is "our own 3D system". No delivery-time promise, no price here
 * (the plans are draft and live on the sign-up page).
 */
export const V3D_NAME = '3Dlor'   // the product's name (founder, 2026-11-22); sentences still say "3D videos"
export const V3D_PATH = '/3dlor'
export const V3D_SIGNUP_PATH = '/3dlor/signup'
/** Sign-in for returning customers (founder, 2026-11-27): the same email code as sign-up, then the account page. */
export const V3D_SIGNIN_PATH = '/3dlor/signin'
export const V3D_ACCOUNT_PATH = '/3dlor/account'
/**
 * 3Dlor's own channel profiles (13 Dec 2026): the how-to audience follows 3Dlor, B2B follows Radlor (founder, 12 Dec).
 * Feeds the `Brand.sameAs` of /3dlor and the visible "Follow 3Dlor" row there. Platform profile URLs, checked by
 * scripts/check-social.sh like SOCIAL. Each profile links back to radlor.com (YouTube, Facebook: /help; Pinterest:
 * radlor.com, claimed site). Instagram and Threads link radlor.com/help (set by the founder on 13 Dec; Threads was made
 * from the Instagram account that night).
 */
export const V3D_SOCIAL: { name: string; url: string }[] = [
  { name: 'YouTube', url: 'https://www.youtube.com/@3dlor' },
  { name: 'Pinterest', url: 'https://www.pinterest.com/3dlor/' },
  { name: 'Facebook', url: 'https://www.facebook.com/people/3Dlor/61597408773815/' },
  { name: 'Instagram', url: 'https://www.instagram.com/3dlor_radlorinc/' },
  { name: 'Threads', url: 'https://www.threads.com/@3dlor_radlorinc' },
]
/**
 * The site's main action (founder, 2026-11-23: 3Dlor is the focus product): the header button on every company page
 * and the home hero's first button, both to V3D_SIGNUP_PATH.
 * ⚠️ TRUE IN BOTH STATES. Until sign-up opens, that page says "Sign-up is not open yet. Write to us and we will set you
 * up." So do not write "Sign up now" or "Create your account" here; "Start" is true whether the form or the email
 * answers.
 */
export const V3D_CTA = `Start with ${V3D_NAME}`
/** One line under the home hero's heading: what 3Dlor is, said the way its own page says it. */
export const V3D_LINE = 'Short 3D videos that show every step so customers set up, use, and fix your product with confidence. Fewer returns. Less support. Better reviews.'
/** The page with the research behind all three products. Every claim on it has a checked source in `content/evidence.ts`. */
export const WHY_PATH = '/why-visual-learning'
/** Every source behind WHY_PATH, on its own page, like /privacy (founder, 2026-11-26). */
export const SOURCES_PATH = `${WHY_PATH}/sources` as const
export const SAMPLES_PATH = '/samples'
/** The help library: every published 3Dlor help page with real product names, grouped by brand (founder, 2026-12-12). */
export const HELP_PATH = '/help'

/**
 * The app's entity id, declared HERE and referenced by the app itself at the same string.
 *
 * ⚠️ Two sites describing one product is only a strength if they agree it IS one product. Both
 * emit `SoftwareApplication` with this exact `@id` and both point `publisher` at
 * `${SITE_URL}/#organization`, so the two pages merge into one node instead of competing as two.
 * Change this string and you silently split the product in half. The app's copy lives in
 * `../milo-story-mode/src/app/site.ts` as `APP_ID`.
 *
 * ⚠️ AND THIS MATTERS MORE THAN IT LOOKS. The product's name until 2026-09-24, "AdaptiveLearn", was a GENERIC
 * phrase — measured 2026-08-19: searching it returned "adaptive learning" the concept plus AdaptedMind,
 * bettermarks, DreamBox and Prodigy — the category, not us. "Radlor" is distinctive and
 * effectively unclaimed. So the brand is what makes the product resolvable, and every schema
 * block, title and page must keep the two attached.
 */
export const APP_ID = `${APP_URL}/#app`

/**
 * THE PRICE, AND THE ONLY PLACE IT IS WRITTEN. Every row of the table on /pricing, the
 * `Offer` blocks in the JSON-LD, the hero fact and the FAQ answers are generated from these
 * six numbers. Do not hand-write a row — add a child count and it answers itself.
 *
 * ⚠️ CENTS, NOT DOLLARS. `7.99 + 4.99` in binary floating point is `12.979999999999999`, and
 * a price that renders as $12.98 on one page and $12.97 on another is the kind of bug nobody
 * finds until a parent screenshots it. Integers throughout; `usd()` is the only formatter.
 *
 * ⚠️ ANNUAL IS A RULE, NOT A LOOKUP TABLE. $75.99 for the first child and $48.00 for each
 * additional reproduces the published figures exactly ($75.99 / $123.99 / $171.99) and keeps
 * answering past them.
 *
 * ⚠️ THE SAVING IS 20.15%–20.74%, NEVER A FLAT 20% OFF. It shrinks as children are added, so
 * the claim is "over 20%" or the actual dollar figure — never a bigger round number than the
 * one that is real. `scripts/check-pricing.mjs` fails the moment that stops being true.
 */
/**
 * The app's LESSON grades, 3–8, each split into modules (KG–2 are 23 story chapters, not listed here; llms.txt says
 * so). ⚠️ COPIED FROM THE APP, NOT DERIVED —
 * `TITLES` in `../milo-story-mode/src/features/lessons/modules.ts`, read off `origin/release` on
 * 2026-09-19 (sw v205). Grade 3 Module 1's title is `MODULE_1_TITLE` in `grade3Module1.ts`.
 * If the app renames or adds a module, this list is stale until it is re-copied; there is no gate.
 *
 * The waitlist form offers these grades too, and stores the number in `waitlist.grade` (CHECK 3–8,
 * migration `20260919000000_waitlist_grade.sql`). Until 2026-09-19 it offered six AGE BANDS
 * ('3-5' … '17-18') into `waitlist.age_band`; that column keeps the answers people gave then.
 * ⚠️ A grade added here that is outside 3–8 fails the CHECK — the insert is refused and the
 * visitor lands on /waitlist/problem. Widen the constraint first.
 */
export const APP_GRADES = [
  { grade: 3, modules: ['Multiplication and Division with 2, 3, 4, 5 and 10', 'Place value through metric measurement',
    'Multiplication and division with 0, 1, 6, 7, 8, 9', 'Multiplication and area', 'Fractions as numbers',
    'Shapes, measuring and graphs'] },
  { grade: 4, modules: ['Place value for addition and subtraction', 'Place value for multiplication and division',
    'Multiplication and division of multi-digit numbers', 'Foundations for fraction operations',
    'Angle measurements and plane figures', 'Place value for decimal fractions'] },
  { grade: 5, modules: ['Place value concepts for multiplication and division with whole numbers',
    'Addition and subtraction with fractions', 'Multiplication and division with fractions',
    'Place value for decimal operations', 'Addition and multiplication with area and volume',
    'Foundations to geometry in the coordinate plane'] },
  { grade: 6, modules: ['Ratios, rates and proportions', 'Operations with fractions and mixed numbers',
    'Operations with decimals', 'Percentages', 'Algebraic expressions and one-step equations',
    'Area, surface area, volume, shapes and angles', 'Data analysis and probability'] },
  { grade: 7, modules: ['Proportional relationships and percent applications', 'Operations with rational numbers',
    'Equivalent expressions, equations and inequalities', 'Geometry', 'Statistics and probability'] },
  { grade: 8, modules: ['Integer exponents, scientific notation and roots', 'Linear relationships, slope and systems',
    'Functions', 'Congruence, similarity and the Pythagorean theorem', 'Volume of cylinders, cones and spheres',
    'Bivariate data and scatter plots'] },
] as const

export const PRICING = {
  currency: 'USD',
  monthly: { first: 799, additional: 499 },
  annual: { first: 7599, additional: 4800 },
  /** ⚠️ Founder's call, 2026-08-30. Past this a family writes to us — there is no published
   *  price for a fifth child and inventing one is exactly what this file exists to prevent. */
  maxChildren: 4,
} as const

/** The one money formatter. Cents in, "$12.98" out. */
export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`

/** What a family of `children` pays. Clamped to `maxChildren` — see the note there. */
export function priceFor(children: number) {
  const n = Math.max(1, Math.min(Math.trunc(children), PRICING.maxChildren))
  const monthly = PRICING.monthly.first + (n - 1) * PRICING.monthly.additional
  const annual = PRICING.annual.first + (n - 1) * PRICING.annual.additional
  const perYearMonthly = monthly * 12
  const saved = perYearMonthly - annual
  const savedPct = (saved / perYearMonthly) * 100
  return {
    children: n,
    monthly,
    annual,
    saved,
    savedPct,
    /**
     * The percentage as it may be PRINTED — floored to one decimal, never rounded.
     * `toFixed(1)` on 20.155% renders "20.2%", which states a discount 0.045 points larger than
     * the one that exists. Small, and still a number we would have to defend. Flooring can only
     * ever understate.
     */
    savedPctLabel: `${(Math.floor(savedPct * 10) / 10).toFixed(1)}%`,
  }
}

/** Every published plan, in order. The table on /pricing is this array. */
export const PLANS = Array.from({ length: PRICING.maxChildren }, (_, i) => priceFor(i + 1))

/**
 * Every page on the site, in one list — the header, the footer and the sitemap all read it, so a
 * page cannot exist in one and be missing from another.
 *
 * `where` is only about the HEADER: at nine pages the header can no longer hold them all, and the
 * ones it drops are the ones a visitor reaches from a link in the text rather than by browsing.
 * The footer carries everything.
 */
export const PAGES = [
  { href: '/', label: 'Home', where: 'footer' },
  // The product page. /adaptivelearn was it until 2026-09-25 and now 308s here (next.config.ts).
  // 2026-10-22 (founder): the products are on the home page's product cards, so the header does not repeat them.
  { href: '/radlic', label: 'Radlic', where: 'footer' },
  // The second product's landing page (founder, 2026-10-22); the app itself stays on askradlor.com.
  { href: '/askradlor', label: ASK_NAME, where: 'footer' },
  // The third product's page (founder, 2026-11-22). Its sign-up lives under it and is not a row here.
  { href: V3D_PATH, label: V3D_NAME, where: 'both' },
  // The seven sample videos, one page for each field (founder, 2026-11-24).
  { href: SAMPLES_PATH, label: 'Samples', where: 'both' },
  // The live help library (founder, 2026-12-12: a visitor must see from the site that the library exists).
  { href: HELP_PATH, label: 'Help library', where: 'both' },
  // The research behind all three products, with its source list (founder, 2026-11-22).
  { href: WHY_PATH, label: 'Why visuals work', where: 'both' },
  // ⚠️ HIDDEN 2026-09-10, founder's call. The page still exists at `app/(site)/_pricing/` — the
  // underscore keeps it out of routing, so /pricing 404s and it is absent from the header, the
  // footer, the sitemap and llms.txt because all four read this list. Restore by renaming the
  // folder back and putting this row back; the BLURB line in `app/llms.txt/route.ts` is kept
  // beside its own note for the same reason. Since 2026-09-18 NO page states a price either: the
  // home hero fact, the /waitlist sentence, the /adaptivelearn FAQ and its JSON-LD offers are
  // gone. PRICING stays as the source for the hidden page and check:pricing; nothing renders it.
  // { href: '/pricing', label: 'Pricing', where: 'both' },
  // ⚠️ HIDDEN 2026-10-22 (founder: "we are not talking to schools yet"). Same as /pricing: the page is at
  // `app/(site)/_for-schools/`, so /for-schools 404s and is in no list. Restore: rename the folder, uncomment this row,
  // its BLURB line in llms.txt and its entry in check-site-claims' CLAIM_PAGES.
  // { href: '/for-schools', label: 'Schools', where: 'both' },
  { href: '/writing', label: 'Radlic notes', where: 'footer' },
  { href: '/about', label: 'About', where: 'both' },
  // Hidden 2026-09-25 (founder: "hide the waitlist from everywhere"; the CTA is now "Try Radlic").
  // The page still answers at /waitlist for old links; restore this row to list it again.
  // { href: '/waitlist', label: 'Waitlist', where: 'footer' },
  { href: '/contact', label: 'Contact', where: 'both' },
  // Returning 3Dlor customers (founder, 2026-11-27): the email code, then their account page. Last in the header.
  { href: V3D_SIGNIN_PATH, label: 'Sign in', where: 'both' },
  { href: '/data-and-safety', label: 'Radlic data & safety', where: 'footer' },
  { href: SOURCES_PATH, label: 'Research sources', where: 'footer' },
  { href: '/privacy', label: 'Privacy', where: 'footer' },
  // ⚠️ The WEBSITE's terms, not the app's. The app has its own, longer Terms of Service on its
  // own origin covering an account and a child's data. Do not point this row at that document.
  { href: '/terms', label: 'Terms', where: 'footer' },
] as const

export const HEADER = PAGES.filter(p => p.where === 'both')
/** The footer's "Other products" group (founder, 2026-11-23): the two other products, and nothing else. Radlic's own pages
 *  (notes, data & safety) are linked from `/radlic` only, not from the company footer (founder, 2026-11-27). */
const OTHER_HREFS: readonly string[] = ['/askradlor', '/radlic']
const RADLIC_OWN: readonly string[] = ['/writing', '/data-and-safety']
export const FOOTER_OTHER = PAGES.filter(p => OTHER_HREFS.includes(p.href))
export const FOOTER = PAGES.filter(p => p.href !== '/' && !OTHER_HREFS.includes(p.href) && !RADLIC_OWN.includes(p.href))

/**
 * Company facts — the only strings on the site not derived from the product itself. They were
 * wrong-by-default rather than invented, so a wrong one stayed visible instead of plausible.
 * All confirmed by the founder 2026-08-29; see docs/brand-facts.md.
 *
 * The year radlor.com was registered, and the year the company counts as founded — they happen
 * to be the same, which is why this was a safe guess, but it is now a confirmed fact rather than
 * an inference from a WHOIS record.
 */
export const FOUNDED_YEAR = '2026'
/**
 * The registered business address. Feeds the `PostalAddress` block in the `Organization` JSON-LD
 * and nothing else — no page prints it, so this is the only place it is written.
 *
 * ⚠️ ONLY `city`, `region` AND `country` ARE PUBLISHED. `street` and `postalCode` are held here
 * and deliberately left out of the JSON-LD. In an `Organization` node the address does entity
 * disambiguation — it tells an answer engine which "Radlor" this is — and `Newark / DE / US`
 * already does that completely. The street line adds nothing a model uses, and this particular
 * one is a mail-forwarding suite (the `#28608` box) shared with thousands of other registrants,
 * so publishing it corroborates the FORWARDING SERVICE as much as it corroborates us — the same
 * failure `scripts/check-social.sh` exists to prevent for `sameAs`.
 *
 * They are kept in full here because the registered address is a real fact the company has, and
 * something outside the JSON-LD may legitimately need it one day. Adding them back to
 * `app/layout.tsx` is a decision, not a fix.
 *
 * ⚠️ `country` was `'IN'` until 2026-08-29, alongside `city: 'TODO'`. It was never verified — a
 * default sitting next to two placeholders. `layout.tsx` used to suppress the entire address
 * block while `city` said TODO, so the wrong country never reached a crawler; that guard is now
 * gone, because with the value filled its condition can no longer be true. Wrong-by-default did
 * its job here, which is the argument for keeping the next unknown a `TODO` and not a plausible
 * guess. Radlor is a Delaware company; the address below is the registered one.
 */
export const LOCATION = {
  street: '254 Chapman Rd, Ste 208 #28608',
  city: 'Newark',
  region: 'DE',
  postalCode: '19702',
  country: 'US',
}
/**
 * The company's own profiles. Feeds BOTH `Organization.sameAs` and the visible footer row — a
 * schema-only claim is the weaker half, exactly as the app links back here visibly rather than
 * only in JSON-LD.
 *
 * ⚠️ THESE ARE THE PLATFORMS' OWN PROFILE URLS, NOT OUR `*.radlor.com` FORWARDS (founder, 2026-12-12).
 * Until then they were GoDaddy forwards, so a handle change was a DNS edit. Two costs ended that: Google
 * reported `linkedin.radlor.com` as a 5xx (2026-12-02), and a forward makes Google follow a redirect before it
 * can match the profile to Radlor. The forwards still work for people; only this list changed. When a handle
 * changes, edit it here. `scripts/check-social.sh` follows every URL and FAILS if one lands on a bare homepage.
 *
 * ⚠️ WHY THAT GATE IS NOT PAPERWORK. `sameAs` is the strongest GEO signal we have, and a crawler
 * that follows `facebook.radlor.com` to `facebook.com/` corroborates FACEBOOK as the entity named
 * Radlor. Measured 2026-08-19, Google already answers "radlor" with a radler and a dissolved
 * Companies House record — a wrong `sameAs` argues against us rather than for us, so an empty
 * array beats a wrong one and the script is what tells the two apart.
 */
export const SOCIAL: { name: string; url: string }[] = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/company/radlor-inc' },
  { name: 'Instagram', url: 'https://www.instagram.com/radlor_inc/' },
  { name: 'Facebook', url: 'https://www.facebook.com/people/Radlor-Inc/61593729350767/' },
  { name: 'X', url: 'https://x.com/Radlor_Inc' },
  { name: 'Threads', url: 'https://www.threads.com/@radlor_inc' },
  // Worth having in `sameAs` out of proportion to its traffic: the org page independently states name=Radlor, blog=radlor.com and
  // email=admin@radlor.com, so it corroborates the entity rather than just listing another handle.
  { name: 'GitHub', url: 'https://github.com/RadlorInc' },
]
