// The two public addresses. The config builds canonicals and the sitemap from the docs' own, and
// analytics loads only on its host, so a preview or local copy never reports.
// Pure and import-free so `npm test` runs it with node --test.

export const SITE_URL = 'https://doc.realtime-bpm-analyzer.com'

/** The only hostname Google Analytics loads on. */
export const PRODUCTION_HOST = new URL(SITE_URL).hostname

/** The website with the free BPM tools, built elsewhere. It also holds both sites' website privacy page. */
export const TOOLS_URL = 'https://www.realtime-bpm-analyzer.com'
