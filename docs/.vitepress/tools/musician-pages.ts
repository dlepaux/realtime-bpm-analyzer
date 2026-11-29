// The musician-facing pages: the home, the tools, the extension's pages and the website's
// privacy notice. Each is served by a separate build once its group moves off this site, while
// the docs (/guide, /api, /examples and the library's own pages) stay here. Same origin, two
// builds: VitePress treats every same-origin link as its own route, so a click from a docs page
// would render this site's old copy of a moved page, or its 404 for one it never built (/tools).
// These paths therefore always load as a full document, which today serves the very same
// VitePress page, so the list ships whole and no group's move needs a docs deploy.
// Pure and import-free so `npm test` runs it with node --test.

/** Clean URLs, as the sitemap and the site's links write them. */
export const MUSICIAN_PAGES: readonly string[] = [
  '/',
  '/tools',
  '/tap-tempo',
  '/metronome',
  '/bpm-to-ms',
  '/video-bpm',
  '/bpm-to-frames',
  '/strobe-light',
  '/extension/',
  '/extension/welcome',
  '/extension/whats-new',
  '/extension/goodbye',
  '/extension/privacy',
  '/website-privacy',
]

// GitHub Pages answers /metronome.html like /metronome, and /extension/index.html like
// /extension/, so each page is matched in both forms.
const htmlForm = (path: string): string => (path.endsWith('/') ? `${path}index.html` : `${path}.html`)

const MATCHED: ReadonlySet<string> = new Set(MUSICIAN_PAGES.flatMap((path) => [path, htmlForm(path)]))

/** Whether a URL path (no query or hash) is one of the musician pages, in either form. */
export function isMusicianPage(pathname: string): boolean {
  return MATCHED.has(pathname)
}

// The page VitePress would render for a path: it lowercases it and treats foo, foo.html, foo/ and
// foo/index alike. The router decision matches on this, so no spelling of a musician page's
// address can slip through as a client-side route to this build's copy.
const pageKey = (pathname: string): string =>
  pathname.toLowerCase().replace(/\.html$/, '').replace(/(^|\/)index$/, '$1').replace(/\/$/, '')

const ROUTED_KEYS: ReadonlySet<string> = new Set(MUSICIAN_PAGES.map(pageKey))

/**
 * Whether VitePress's router must hand `to` to the browser as a full load instead of
 * rendering it itself. `current` is the address the visitor is on (location.href).
 * The router also calls this on the first load with the current address, which must stay
 * VitePress's: that page is already this build's, and loading it again would loop.
 */
export function needsFullLoad(to: string, current: string): boolean {
  const here = new URL(current)
  const target = new URL(to, here)
  if (target.origin !== here.origin) return false
  const key = pageKey(target.pathname)
  return key !== pageKey(here.pathname) && ROUTED_KEYS.has(key)
}

const URL_ENTRY = /<url>[\s\S]*?<\/url>/g
const LOC = /<loc>([^<]*)<\/loc>/

/**
 * The docs' own sitemap: the site's sitemap.xml with the musician pages' entries taken out,
 * everything else exactly as VitePress wrote it.
 */
export function docsSitemap(sitemapXml: string): string {
  return sitemapXml.replace(URL_ENTRY, (entry) => {
    const loc = LOC.exec(entry)?.[1]
    if (loc === undefined) throw new Error(`sitemap entry without a <loc>: ${entry}`)
    return isMusicianPage(new URL(loc).pathname) ? '' : entry
  })
}
