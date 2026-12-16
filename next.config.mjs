import nextra from 'nextra'

// Search: Nextra 4 uses Pagefind for client-side full-text search.
// - Pagefind runs as a postbuild step (see package.json "postbuild")
// - Index generated from built HTML into public/_pagefind/
// - UI is the shell's ⌘K palette (components/shell/search-dialog.tsx)
//
// Future options:
// - Algolia DocSearch (free for docs sites, apply at docsearch.algolia.com)
//   Requires: ALGOLIA_APP_ID, ALGOLIA_API_KEY, ALGOLIA_INDEX_NAME env vars
// - AI-powered search using Advizr's own infrastructure

const withNextra = nextra({
  contentDirBasePath: '/docs'
})

// [Btrust] The response headers a buyer's security rating scan (SecurityScorecard,
// UpGuard) reads, the same set advizr.ca and advizrclients.com send.
// Content-Security-Policy is Report-Only: the browser logs what it would block
// and blocks nothing. It lists what the docs load today, read off a walk of
// every page in the sitemap: Vercel Web Analytics and Speed Insights (same
// origin), Pagefind search (WebAssembly), and Google Analytics, which loads
// only after a visitor accepts the cookie banner. HSTS is Vercel's own and is
// left alone: no includeSubDomains, no preload.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.googletagmanager.com https://*.googletagmanager.com https://vercel.live",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com https://vercel.com https://vercel.live",
  "font-src 'self' data: https://vercel.live",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://vercel.live wss://ws-us3.pusher.com",
  "frame-src 'self' https://vercel.live",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'"
].join('; ')

// nosniff goes on every response: it is what stops a browser running a file
// served as the wrong type.
const NOSNIFF_HEADERS = [{ key: 'X-Content-Type-Options', value: 'nosniff' }]

// The other four only mean something on a page, so they stay off the build
// files under /_next/ and off files with an extension (Pagefind's index, the
// .md mirrors, images). On those the CSP line alone is about 1.3 KB of header
// per file, the same weight that pushed advizr.ca's script budget over.
const PAGE_HEADERS = [
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy-Report-Only', value: CSP_REPORT_ONLY }
]

// Every path except /_next/... and anything ending in a file extension. Matches "/".
const PAGE_PATHS = '/:path((?!_next/)(?!.*\\.[A-Za-z0-9]+$).*)'

export default withNextra({
  // Keep the dev indicator out of Playwright visual-baseline screenshots
  devIndicators: false,
  experimental: {
    // Native React/Next View Transitions for ~180ms cross-fade page nav
    // (CSS in globals.css; disabled by the reduced-motion kill-switch)
    viewTransition: true
  },
  turbopack: {
    root: import.meta.dirname
  },
  async headers() {
    return [
      { source: '/:path*', headers: NOSNIFF_HEADERS },
      { source: PAGE_PATHS, headers: PAGE_HEADERS }
    ]
  },
  async redirects() {
    return [
      // ---------------------------------------------------------------
      // Tier pages retired (2026-10-18). Advizr sells one monthly retainer,
      // priced in the proposal after the mapping calls, so the three tier
      // pages are gone. Their URLs, and the raw markdown mirrors that
      // llms.txt used to list, land on the pricing page instead of a 404.
      // ---------------------------------------------------------------
      { source: '/docs/services/pricing/catalyst', destination: '/docs/services/pricing', permanent: true },
      { source: '/docs/services/pricing/acceleration', destination: '/docs/services/pricing', permanent: true },
      { source: '/docs/services/pricing/partnership', destination: '/docs/services/pricing', permanent: true },
      { source: '/docs/services/pricing/catalyst.md', destination: '/docs/services/pricing.md', permanent: true },
      { source: '/docs/services/pricing/acceleration.md', destination: '/docs/services/pricing.md', permanent: true },
      { source: '/docs/services/pricing/partnership.md', destination: '/docs/services/pricing.md', permanent: true },
      // ---------------------------------------------------------------
      // Platform IA rebuild (2026-08). The docs described an eight-tab
      // sidebar (Home / Chat / Goals / Documents / Proposals / Learn /
      // Book / Help) that the product replaced with five rail sections.
      // These map every old URL onto the surface that now does that job.
      // Specific rules first; the section fallback last.
      // ---------------------------------------------------------------
      { source: '/docs/platform/dashboard/home', destination: '/docs/platform/today/dashboard', permanent: true },
      { source: '/docs/platform/dashboard/chat', destination: '/docs/platform/your-team/interact', permanent: true },
      { source: '/docs/platform/dashboard/goals', destination: '/docs/platform/engagement/objectives', permanent: true },
      { source: '/docs/platform/dashboard/documents', destination: '/docs/platform/learn/brain', permanent: true },
      { source: '/docs/platform/dashboard/learn', destination: '/docs/platform/learn/brain', permanent: true },
      { source: '/docs/platform/dashboard/book', destination: '/docs/platform/features/booking-and-scheduling', permanent: true },
      { source: '/docs/platform/dashboard/help', destination: '/docs/platform/features/getting-help', permanent: true },
      // Proposals has no successor: the vocabulary is retired and /proposals
      // is a redirect shell in the product. Sent to the section overview, and
      // deliberately not permanent in case it earns a page again.
      { source: '/docs/platform/dashboard/proposals', destination: '/docs/platform', permanent: false },
      { source: '/docs/platform/dashboard', destination: '/docs/platform/today/dashboard', permanent: true },
      // features/ splits: one page became two, one moved section.
      { source: '/docs/platform/features/runs-and-workflows', destination: '/docs/platform/engagement/runs', permanent: true },
      { source: '/docs/platform/features/analytics', destination: '/docs/platform/value/analytics', permanent: true },
      { source: '/docs/platform/features/team-management', destination: '/docs/platform/your-team/team', permanent: true },
      // Onboarding slugs renamed to the words the product uses.
      { source: '/docs/platform/onboarding/uploading-documents', destination: '/docs/platform/onboarding/adding-sources', permanent: true },
      { source: '/docs/platform/onboarding/using-chat', destination: '/docs/platform/onboarding/talking-to-your-team', permanent: true },
      // Section folders have no index page, so a bare folder URL 404s. The
      // footer has linked at /docs/platform/features since before the IA
      // rebuild and it has 404'd the whole time. Each folder now lands on its
      // first page. Not permanent: an index page may earn these URLs later.
      { source: '/docs/platform/today', destination: '/docs/platform/today/dashboard', permanent: false },
      { source: '/docs/platform/engagement', destination: '/docs/platform/engagement/objectives', permanent: false },
      { source: '/docs/platform/your-team', destination: '/docs/platform/your-team/tasks', permanent: false },
      { source: '/docs/platform/value', destination: '/docs/platform/value/analytics', permanent: false },
      { source: '/docs/platform/learn', destination: '/docs/platform/learn/brain', permanent: false },
      { source: '/docs/platform/features', destination: '/docs/platform/features/command-palette', permanent: false },
      { source: '/docs/platform/faq', destination: '/docs/platform/faq/general', permanent: false },
      { source: '/docs/platform/onboarding', destination: '/docs/platform/onboarding/welcome', permanent: false },
      { source: '/docs/platform/account', destination: '/docs/platform/account/login-and-security', permanent: false },
      // The footer's What We Build link has pointed at this bare folder since
      // the Instrument Grade rebuild and 404'd on every page. Same rule as above.
      { source: '/docs/services/what-we-build', destination: '/docs/services/what-we-build/lead-generation', permanent: false },
      // Internal component reference pages quarantined out of public content (2026-06)
      { source: '/docs/resources/component-demo', destination: '/docs/resources', permanent: true },
      { source: '/docs/resources/component-preview', destination: '/docs/resources', permanent: true },
      // Instrument Grade dev gallery (PR-B) quarantined the same way in production;
      // stays reachable locally (next start) for visual verification
      ...(process.env.VERCEL ? [{ source: '/design/preview', destination: '/docs', permanent: false }] : []),
      // /design/preview-docs (PR-C's shell preview) retired in PR-D — the
      // shell is live on every route now
      { source: '/design/preview-docs/:path*', destination: '/docs', permanent: false },
      // Placeholder status page removed until a real status provider ships
      { source: '/docs/resources/status', destination: '/docs/resources', permanent: false },
      // _drafts briefly built as live pages (Nextra's underscore exclusion
      // covers meta files only, not directories — drafts now live outside
      // content/ in /drafts)
      { source: '/docs/architecture/_drafts/:path*', destination: '/docs/architecture', permanent: false },
      // Architecture subsections collapsed while pages are rebuilt with verified content;
      // remove each entry as its subsection returns to the sidebar
      { source: '/docs/architecture/client-platform/:path*', destination: '/docs/architecture', permanent: false },
      { source: '/docs/architecture/database/:path*', destination: '/docs/architecture', permanent: false },
      { source: '/docs/architecture/automation-pipeline/:path*', destination: '/docs/architecture', permanent: false },
      { source: '/docs/architecture/engineering/:path*', destination: '/docs/architecture', permanent: false },
      { source: '/docs/architecture/api-reference/:path*', destination: '/docs/architecture', permanent: false }
    ]
  }
})
