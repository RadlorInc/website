import type { NextConfig } from "next";
import { SITE_HOST } from "./site";

/**
 * Security headers on every page. The site loads nothing from another origin (check:site-claims holds that on the
 * live pages), so the policy is `'self'` everywhere, with two allowances:
 *   · `'unsafe-inline'` scripts: Next's own hydration scripts and the JSON-LD blocks are inline; a nonce would force
 *     every page to render dynamically. The site has no user input to inject.
 *   · `'unsafe-eval'` in development only: React's dev build uses eval; production never gets it.
 * HSTS stays Vercel's default: `includeSubDomains` would also bind the *.radlor.com forwards, which this repo does not
 * control. `npm run check:headers` fails if any of these goes missing from the live site.
 */
const dev = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  // Every image here is a small ready-made file (webp illustrations of 30–70 KB, the wordmark PNGs), so the resizer
  // only upscaled an 850 px drawing to "1920" or "3840" and sent the same bytes back — and locally it hung on those
  // sizes, so on a laptop only one journey picture appeared (founder, 2026-09-29). The files are served as they are.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        ],
      },
      // A copy of the site on any other host (radlor-site.vercel.app, preview deploys, *.vercel.app) must not compete
      // with radlor.com in search. www.radlor.com 308s to radlor.com before this applies.
      {
        source: "/:path*",
        missing: [{ type: "host", value: SITE_HOST }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  // The product page moved when the product was renamed (AdaptiveLearn → Radlic, 2026-09-24/25). A 308 keeps every
  // old link and search result working and tells search engines the move is permanent.
  async redirects() {
    return [
      { source: "/adaptivelearn", destination: "/radlic", permanent: true },
      // The waitlist is no longer the way in: "Try Radlic" is (founder, N23, 2026-09-26). Exact path only — the form's
      // outcome pages /waitlist/thanks and /waitlist/problem stay, because /api/waitlist still answers old forms.
      { source: "/waitlist", destination: "/radlic", permanent: true },
      // The third product was named 3Dlor (founder, 2026-11-22); its pages moved from /3d-videos. The API moved too,
      // but is not redirected: Stripe does not follow redirects, so its webhook URL was changed instead.
      { source: "/3d-videos", destination: "/3dlor", permanent: true },
      { source: "/3d-videos/:path*", destination: "/3dlor/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
