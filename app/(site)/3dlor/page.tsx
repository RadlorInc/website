/**
 * radlor.com/3dlor — the third product (founder, 2026-11-22): 3D how-to, setup and support video libraries for
 * product brands. A service page: what it is, who it is for, the demo, how the work goes, the limits, one sign-up button.
 *
 * ⚠️ EVERY CLAIM RESTATES THE PRODUCT'S OWN PITCH NOTES as read on 2026-11-22. Rules that a build cannot check:
 *   · never say how the videos are made: the wording is "our own 3D system";
 *   · no delivery-time promise and no price (the plans are draft; they live on the sign-up page);
 *   · no people and no animals in any picture or video of this product;
 *   · the limits section stays, without the "no case studies yet" line (founder, 2026-11-25); never claim case studies we do not have.
 * The demo is the water filter sample, frames only, no third party.
 *
 * ⚠️ The sign-up route (`/3dlor/signup`) is built in a separate change. This page only links to it.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { ManualScroll } from '@/components/visual/ManualScroll'
import { ManualToVideo } from '@/components/visual/ManualToVideo'
import { V3dStory } from '@/components/visual/V3dStory'
import { COMPANY, HELP_PATH, SAMPLES_PATH, SITE_URL, SUPPORT_EMAIL, V3D_NAME, V3D_PATH, V3D_SIGNIN_PATH, V3D_SIGNUP_PATH, V3D_SOCIAL, WHY_PATH } from '@/site'

const TITLE = `${V3D_NAME}: how-to and support videos for your product`

export const metadata: Metadata = {
  title: { absolute: `${TITLE} · ${COMPANY}` },
  description:
    'A library of short 3D videos that show your customers how to set up, use, clean and fix your product. We start from product photos; no film crew and no app.',
  alternates: { canonical: V3D_PATH },
  openGraph: { url: `${SITE_URL}${V3D_PATH}`, title: TITLE },
}

function ServiceJsonLd() {
  const json = {
    '@type': 'Service',
    '@id': `${SITE_URL}${V3D_PATH}#service`,
    name: V3D_NAME,
    serviceType: '3D how-to, setup and support videos for consumer products',
    url: `${SITE_URL}${V3D_PATH}`,
    description: metadata.description,
    provider: { '@id': `${SITE_URL}/#organization` },
    audience: { '@type': 'BusinessAudience', name: 'Product brands' },
    brand: { '@id': `${SITE_URL}${V3D_PATH}#brand` },
  }
  // 3Dlor is a brand of Radlor, not a company of its own: a Brand node with its profiles, tied to the Organization
  const brand = {
    '@type': 'Brand',
    '@id': `${SITE_URL}${V3D_PATH}#brand`,
    name: V3D_NAME,
    url: `${SITE_URL}${V3D_PATH}`,
    logo: `${SITE_URL}/brand/3dlor/3dlor-horizontal.svg`,
    description: 'Short 3D how-to, setup and fix videos for everyday products, by Radlor.',
    sameAs: V3D_SOCIAL.map(s => s.url),
  }
  const graph = { '@context': 'https://schema.org', '@graph': [json, brand, { '@id': `${SITE_URL}/#organization`, brand: { '@id': brand['@id'] } }] }
  return <script type="application/ld+json">{JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
}

const btn = 'rl-cta inline-flex min-h-11 items-center rounded-full px-6 py-3 font-medium'
const primary = `${btn} bg-accent text-on-accent hover:opacity-90`
const quiet = `${btn} rl-cta-quiet border border-line hover:border-foreground transition-colors`
const eyebrow = 'font-medium text-muted'

export default function ThreeDVideos() {
  return (
    <>
      <section className="mx-auto max-w-[76rem] px-6 pt-8 pb-16 sm:pt-12">
        {/* The 3Dlor logo (brand kit 12 Dec 2026, ~/Radlor/brand/3dlor). The file carries its own clear space. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/3dlor/3dlor-horizontal.svg" alt={V3D_NAME} width={505} height={148} className="-ml-[0.55rem] mb-2 h-12 w-auto" />
        <p className={eyebrow}>For product brands</p>
        <h1 className="mt-3 text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-6xl">Show customers how your product works.</h1>
        <div className="mt-4 flex flex-col items-start gap-x-10 gap-y-5 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-[46rem] text-lg leading-relaxed text-muted">
            Short 3D videos for one product. Your customers watch the step, then do the step. <span className="block text-sm">Plans are on the sign-up page.</span>
          </p>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href={V3D_SIGNUP_PATH} className={primary}>Sign up</Link>
            <Link href={SAMPLES_PATH} className={quiet}>See the samples</Link>
            <Link href={HELP_PATH} className={quiet}>Open the help library</Link>
            <p className="w-full text-sm text-muted">Already a customer? <Link href={V3D_SIGNIN_PATH} className="rl-link text-accent">Sign in</Link></p>
          </div>
        </div>
        <ManualToVideo />
      </section>

      {/* THE DEMO IS THE VISITOR'S SCROLL, the same as home (2026-11-24). */}
      <div id="demo"><ManualScroll /></div>

      <V3dStory />

      <section className="mx-auto max-w-5xl px-6 pt-16 pb-4 text-center">
        <h2 className="font-display text-3xl sm:text-4xl">Start with one product.</h2>
        <p className="mx-auto mt-3 max-w-[34rem] text-muted">
          Pick a plan on the sign-up page. Questions first? <a className="rl-link text-accent" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
        <Link href={V3D_SIGNUP_PATH} className={`${primary} mt-6`}>Sign up</Link>
        <p className="mt-4 text-sm text-muted">Already a customer? <Link href={V3D_SIGNIN_PATH} className="rl-link text-accent">Sign in</Link></p>
        <p className="mt-6"><Link href={WHY_PATH} className="rl-link text-accent">The research and its limits</Link></p>
        <p className="mt-6 text-sm text-muted">
          Follow {V3D_NAME}:{' '}
          {V3D_SOCIAL.map((s, i) => (
            <span key={s.name}>{i > 0 && ' · '}<a href={s.url} rel="me noopener" target="_blank" className="rl-link text-accent">{s.name}</a></span>
          ))}
        </p>
      </section>
      <ServiceJsonLd />
    </>
  )
}
