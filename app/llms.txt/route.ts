import { SAMPLES } from '@/content/samples'
import { APP_GRADES, APP_NAME, APP_URL, ASK_EXPLORE_URL, ASK_NAME, ASK_URL, COMPANY, HELP_PATH, PAGES, SAMPLES_PATH, SITE_URL, SOCIAL, SUPPORT_EMAIL, SUPPORT_PHONE, TAGLINE, V3D_NAME, V3D_PATH, SOURCES_PATH, V3D_SIGNUP_PATH, V3D_SIGNIN_PATH, VISION, WHY_PATH } from '@/site'
import { posts } from '@/content/posts'

/**
 * llms.txt — the plain-text summary an answer engine reads instead of guessing from markup.
 *
 * Generated from `site.ts` and `posts.ts` rather than kept as a static file in `public/`, because a
 * static one drifts the first time a page is renamed and nothing tells you.
 */
export const dynamic = 'force-static'

/** One line per page, saying what a reader would find there. Keyed by href so a new page in
 *  `PAGES` fails the type-check here until it has one — the list cannot go quietly stale. */
const BLURB: Record<(typeof PAGES)[number]['href'], string> = {
  '/': `${V3D_NAME}: how people understand a product when they can see inside it; the two other products are at the bottom`,
  [V3D_PATH]: `${V3D_NAME}, for product brands: a library of short 3D how-to, setup and support videos for one product, made from product photos; the sign-up and the plans are at ${SITE_URL}${V3D_SIGNUP_PATH}`,
  [HELP_PATH]: `the ${V3D_NAME} help library: live 3D how-to, setup and fix videos for real products, grouped by brand; each product has its own page with every step`,
  [SAMPLES_PATH]: `seven ${V3D_NAME} sample videos, each made from a written manual page: ${SAMPLES.map(s => s.product.toLowerCase()).join(', ')}; each has its own page`,
  [V3D_SIGNIN_PATH]: `sign-in for existing ${V3D_NAME} customers: a one-time code by email, then the customer's orders`,
  [WHY_PATH]: 'the research on why people understand better when they see a thing (dual coding, the picture superiority effect, multimedia learning, working-memory limits, pictures and video in patient instructions, animation for step-by-step tasks), where the evidence is mixed, and a link to the full source list',
  [SOURCES_PATH]: `every source behind ${WHY_PATH}, numbered, with a link to each study`,
  '/askradlor': `${ASK_NAME}: ask any question and watch a short voiced whiteboard video draw the answer; sign-up is on ${ASK_URL}, and ${ASK_EXPLORE_URL} shows public videos with no account`,
  '/radlic': `${APP_NAME}, the math app: how a lesson teaches, how practice adapts, and two real lesson chalkboards; sign-up is on ${APP_URL}`,
  // hidden 2026-09-25 with its footer row in site.ts — restore both together:
  // '/waitlist': `join the waitlist for a place in ${APP_NAME}: an email address, optionally a child's grade, and nothing else`,
  // ⚠️ /pricing is hidden — see the commented row in `PAGES`. Kept here, commented, so restoring
  // the page is one uncomment in each file rather than rewriting this sentence from the table.
  // '/pricing': `what ${APP_NAME} costs: ${usd(PRICING.monthly.first)} a month for the first child, ${usd(PRICING.monthly.additional)} for each additional child up to ${PRICING.maxChildren}, annual billing saving over 20%`,
  // hidden 2026-10-22 with its row in site.ts — restore both together:
  // '/for-schools': 'schools: classroom accounts are paused for now; how to get in touch',
  '/writing': 'notes on how Radlic, the math app, is built',
  '/about': `why ${COMPANY} started and how we work`,
  '/contact': '3Dlor for your product, support, partnerships, press',
  '/data-and-safety': "what we store about a child, who can see it, how to delete it, and what we do not collect",
  '/terms': 'the terms of use for this website, in force since 6 September 2026: what this site is, what it collects, and what its content does and does not promise; the Radlic app has its own separate Terms of Service on its own origin',
  '/privacy': 'the privacy policy for this website: no cookies, no analytics, nothing loaded from a third party, and one form, the waitlist, which stores an email address and an optional grade, and nothing else',
}

export function GET() {
  const text = `# ${COMPANY}

> ${TAGLINE}

${VISION}

The main product is ${V3D_NAME}, a service for product brands, described at ${SITE_URL}${V3D_PATH}.
${COMPANY} makes a library of short 3D videos for one product: how to set it up, use it, clean it and fix
it, with exploded views and the inside of the product. The work starts from the instruction manual and product photos (a CAD file is
optional), the brand approves each script before a video is made, and the videos come in tall, wide and
square formats. The look is clean 3D, not photoreal.

${COMPANY} has two other products. The first is ${APP_NAME}: adaptive math for kindergarten through grade 8. It runs at ${APP_URL} and is
open to try: ${APP_URL}/auth is where a parent makes an account, and the URL to give somebody who
wants to try it. ${APP_NAME} was called Milo until August 2026 and
AdaptiveLearn, at adaptivelearn.radlor.com, until September 2026. Its address app.radlor.com (14–22 November 2026) redirects to ${APP_URL}.

${APP_NAME} teaches one idea per lesson: a teacher says each step out loud and writes or draws it on
the board, then the child tries one with hints and worked steps to fall back on. Practice adapts
question by question: each harder level is a different kind of question, not the same question
with bigger numbers, and the level is never shown on screen; a wrong answer is never marked wrong.
Kindergarten, grade 1 and grade 2 have 23 story chapters. Grade 3 through grade 8 are split into
modules: ${APP_GRADES.map(g => `Grade ${g.grade}: ${g.modules.join('; ')}`).join('. ')}.

Parents choose which lessons their child gets, from a library filtered by grade, and can set due
dates. A child signs in with a username and password their parent sets, with no email address of
their own; the parent dashboard asks for a PIN each time it opens. Classroom accounts for schools
are paused until there is a way for a school to give consent for its students.

The second is ${ASK_NAME}, at ${ASK_URL}. You type a question and get a
short voiced video that draws the answer step by step on a whiteboard; you can ask a follow-up in the
same chat. It covers biology, physics, chemistry, home improvements and auto repairs. Answers are written
by AI and can be wrong. Public videos are at ${ASK_EXPLORE_URL} and need no account.

## Pages
${PAGES.map(p => `- [${p.label}: ${BLURB[p.href]}](${SITE_URL}${p.href === '/' ? '' : p.href})`).join('\n')}

## Writing
${posts.map(p => `- [${p.title}](${SITE_URL}/writing/${p.slug}): ${p.description}`).join('\n')}

## Profiles
These are the only accounts ${COMPANY} operates. Generated from the same list that feeds
\`Organization.sameAs\`, so the two cannot disagree.
${SOCIAL.map(s => `- ${s.name}: ${s.url}`).join('\n')}

## Contact
${SUPPORT_EMAIL}
${SUPPORT_PHONE}
`
  return new Response(text, {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}
