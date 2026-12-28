// Run with `npm test`. The built-site checks catch what they claim to catch.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NOT_IN_SITEMAP, seoProblems } from './seo-output.ts'
import type { BuiltSite } from './built-site.ts'
import { SITE_DESCRIPTION } from '../.vitepress/tools/page-description.ts'
import { SITE_URL as SITE } from '../.vitepress/tools/site-url.ts'

const TIME = '<time datetime="2026-11-03T10:00:00.000Z" data-v-1>November 3, 2026</time>'
const DATES = '"datePublished":"2025-02-01T09:00:00.000Z","dateModified":"2026-11-03T10:00:00.000Z"'
const GUIDE = `<meta property="og:type" content="article"><script type="application/ld+json">{"@graph":[{"@type":"TechArticle",${DATES}}]}</script><p>Last updated: ${TIME}</p>`
const NOINDEX = '<meta name="robots" content="noindex">'
const GUIDES = ['node', 'getting-started', 'how-it-works', 'performance', 'react-bpm-hook', 'cli', 'mcp', 'java', 'python', 'csharp', 'swift']
const canonical = (url: string) => `<link rel="canonical" href="${SITE}${url}">`
const description = (text: string) => `<meta name="description" content="${text}">`
const sitemap = (urls: readonly string[]) => urls.map((url) => `<url><loc>${SITE}${url}</loc></url>`).join('')
// The clean URLs of the fixture's indexable pages, all in its sitemap by default.
const LISTED = ['/', '/privacy', ...GUIDES.map((name) => `/guide/${name}`)]

function site(overrides: Record<string, string> = {}): BuiltSite {
  const files: Record<string, string> = {
    'index.html': `${canonical('/')}${description('Read the tempo of audio')}<h1 class="heading"><!--[--><span class="name">Realtime BPM Analyzer</span></h1>`,
    'sitemap.xml': sitemap(LISTED),
    'privacy.html': `${canonical('/privacy')}${description('What the library collects')}<p>privacy</p>`,
    '404.html': '<h1>Page not found</h1>',
    ...Object.fromEntries(GUIDES.map((name) => [`guide/${name}.html`, `${canonical(`/guide/${name}`)}${description(`The ${name} guide`)}${GUIDE}`])),
    ...overrides,
  }
  return { paths: Object.keys(files), read: (path) => files[path] ?? '' }
}

test('seoProblems: a site that follows the rules passes', () => {
  assert.deepEqual(seoProblems(site()), [])
})

test('seoProblems: the front page has one h1, with words in it', () => {
  const front = (html: string) => seoProblems(site({ 'index.html': `${canonical('/')}${description('Read the tempo of audio')}${html}` }))
  assert.deepEqual(front('<h1>Realtime BPM Analyzer</h1><h1>Install</h1>'), ['front page: 2 h1 elements, expected 1'])
  assert.deepEqual(front('<p>Realtime BPM Analyzer</p>'), ['front page: 0 h1 elements, expected 1'])
  assert.deepEqual(front('<h1><!--[--><span> </span></h1>'), ['front page: an empty h1'])
})

// Since both reached npm and their noindex was lifted, the CLI and MCP
// guides are held to every guide's rules: indexable, in the sitemap, an article with its dates.
test('seoProblems: the CLI and MCP guides are guides like the others', () => {
  const noindex = site({ 'guide/cli.html': `${NOINDEX}${canonical('/guide/cli')}${GUIDE}`, 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/cli')) })
  assert.deepEqual(seoProblems(noindex), ['guide/cli.html: noindex'])
  const undated = site({ 'guide/mcp.html': `${canonical('/guide/mcp')}<meta property="og:type" content="article"><p>mcp</p>` })
  assert.match(seoProblems(undated).join(), /guide\/mcp\.html: no TechArticle,guide\/mcp\.html: no datePublished/)
  const unlisted = site({ 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/mcp')) })
  assert.deepEqual(seoProblems(unlisted), ['guide/mcp.html: indexable but not in the sitemap'])
})

// Since their ports reached Maven Central and PyPI and their noindex was lifted,
// the Java and Python guides are held to every guide's rules too.
test('seoProblems: the Java and Python guides are guides like the others', () => {
  const noindex = site({ 'guide/java.html': `${NOINDEX}${canonical('/guide/java')}${GUIDE}`, 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/java')) })
  assert.deepEqual(seoProblems(noindex), ['guide/java.html: noindex'])
  const undated = site({ 'guide/python.html': `${canonical('/guide/python')}<meta property="og:type" content="article"><p>python</p>` })
  assert.match(seoProblems(undated).join(), /guide\/python\.html: no TechArticle,guide\/python\.html: no datePublished/)
  const unlisted = site({ 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/python')) })
  assert.deepEqual(seoProblems(unlisted), ['guide/python.html: indexable but not in the sitemap'])
})

// Since their publish flip the C# and Swift guides are held to every guide's rules too.
test('seoProblems: the C# and Swift guides are guides like the others', () => {
  const noindex = site({ 'guide/csharp.html': `${NOINDEX}${canonical('/guide/csharp')}${GUIDE}`, 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/csharp')) })
  assert.deepEqual(seoProblems(noindex), ['guide/csharp.html: noindex'])
  const undated = site({ 'guide/swift.html': `${canonical('/guide/swift')}<meta property="og:type" content="article"><p>swift</p>` })
  assert.match(seoProblems(undated).join(), /guide\/swift\.html: no TechArticle,guide\/swift\.html: no datePublished/)
  const unlisted = site({ 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/swift')) })
  assert.deepEqual(seoProblems(unlisted), ['guide/swift.html: indexable but not in the sitemap'])
})

test('seoProblems: every other guide is an article with a server-rendered date', () => {
  const bare = site({ 'guide/node.html': '<meta property="og:type" content="website"><time datetime="2026-11-03"></time>' })
  const problems = seoProblems(bare).join()
  for (const expected of [/no TechArticle/, /no datePublished/, /no dateModified/, /og:type is not article/, /date is empty/]) {
    assert.match(problems, expected)
  }
})

test('seoProblems: a guide is not published after its last change', () => {
  const later = GUIDE.replace('"datePublished":"2025-02-01', '"datePublished":"2026-12-01')
  assert.match(seoProblems(site({ 'guide/node.html': `${canonical('/guide/node')}${later}` })).join(),
    /guide\/node\.html: datePublished 2026-12-01T09:00:00\.000Z is after dateModified/)
})

test('seoProblems: a page meant to rank that is missing from the sitemap fails', () => {
  const missing = site({ 'sitemap.xml': sitemap(LISTED.filter((url) => url !== '/guide/performance')) })
  assert.deepEqual(seoProblems(missing), ['guide/performance.html: indexable but not in the sitemap'])
  const newPage = site({ 'bpm-to-ms.html': `${canonical('/bpm-to-ms')}<h1>BPM to ms</h1>` })
  assert.deepEqual(seoProblems(newPage), ['bpm-to-ms.html: indexable but not in the sitemap'])
  const folder = site({ 'tools/index.html': `${canonical('/tools/')}<h1>Tools</h1>` })
  assert.deepEqual(seoProblems(folder), ['tools/index.html: indexable but not in the sitemap'])
  const folderListed = site({ 'tools/index.html': `${canonical('/tools/')}${description('Tools')}<h1>Tools</h1>`, 'sitemap.xml': sitemap([...LISTED, '/tools/']) })
  assert.deepEqual(seoProblems(folderListed), [])
})

test('seoProblems: a page in the sitemap that is noindex fails, in either attribute order', () => {
  const tagged = site({ 'privacy.html': `${canonical('/privacy')}${description('What the library collects')}<meta content="noindex, nofollow" name="robots">` })
  assert.deepEqual(seoProblems(tagged), [`${SITE}/privacy: in the sitemap but noindex`])
})

test('seoProblems: every sitemap URL has one canonical, its own, and a built page', () => {
  const other = site({ 'privacy.html': `${canonical('/privacy.html')}<p>privacy</p>` })
  assert.match(seoProblems(other).join(), /\/privacy: canonical is .*\/privacy\.html, expected the sitemap URL/)
  const none = site({ 'privacy.html': '<p>privacy</p>' })
  assert.match(seoProblems(none).join(), /\/privacy: canonical is missing/)
  const two = site({ 'privacy.html': `${canonical('/privacy')}${canonical('/')}` })
  assert.match(seoProblems(two).join(), /\/privacy: canonical is .*, .*expected/)
  const ghost = site({ 'sitemap.xml': sitemap([...LISTED, '/tap-tempo']) })
  assert.deepEqual(seoProblems(ghost), [`sitemap: ${SITE}/tap-tempo has no built page`])
  const offSite = site({ 'sitemap.xml': sitemap(LISTED).replace(`${SITE}/privacy`, 'https://realtime-bpm-analyzer.com/privacy') })
  assert.match(seoProblems(offSite).join(), /is not on https:\/\/doc\./)
})

test('seoProblems: noindex pages and the listed exclusions stay out of the sitemap without a problem', () => {
  const quiet = site({
    'readme.html': '<meta name="robots" content="noindex, nofollow">',
    'google4e3a3e9414465dcf.html': 'google-site-verification: google4e3a3e9414465dcf.html',
    'examples/01-vanilla-basic/index.html': '<div id="app"></div>',
  })
  assert.deepEqual(seoProblems(quiet), [])
  for (const { reason } of NOT_IN_SITEMAP) assert.ok(reason.length > 10, 'each exclusion says why')
})

test('seoProblems: no page carries an empty @graph', () => {
  const empty = site({ 'privacy.html': '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[]}</script>' })
  assert.match(seoProblems(empty).join(), /privacy\.html: an empty @graph/)
})

// The API reference and the copied root files all carried the site's description.
test('seoProblems: every page in the sitemap has a description of its own', () => {
  const fallback = site({ 'privacy.html': `${canonical('/privacy')}${description(SITE_DESCRIPTION)}` })
  assert.deepEqual(seoProblems(fallback), ["privacy.html: the site's default meta description"])
  const shared = site({ 'privacy.html': `${canonical('/privacy')}${description('Read the tempo of audio')}` })
  assert.deepEqual(seoProblems(shared), [
    'index.html: the same meta description as privacy.html',
    'privacy.html: the same meta description as index.html',
  ])
  const none = site({ 'guide/node.html': `${canonical('/guide/node')}${GUIDE}` })
  assert.deepEqual(seoProblems(none), ['guide/node.html: no meta description'])
  // Either attribute order.
  const reversed = site({ 'privacy.html': `${canonical('/privacy')}<meta content="${SITE_DESCRIPTION}" name="description">` })
  assert.deepEqual(seoProblems(reversed), ["privacy.html: the site's default meta description"])
})

test('seoProblems: a link to an anchor its page lacks is caught, on the same page or another', () => {
  const linking = (href: string) => seoProblems(site({
    'privacy.html': `${canonical('/privacy')}${description('What the library collects')}<h2 id="what-we-keep">Kept</h2><a class="x" href="${href}">there</a>`,
  }))
  for (const href of ['#what-we-keep', './privacy#what-we-keep', `${SITE}/privacy#what-we-keep`, 'https://example.com/#gone']) {
    assert.deepEqual(linking(href), [], href)
  }
  assert.deepEqual(linking('#what_we_keep'), ['privacy.html: no anchor at /privacy#what_we_keep'])
  assert.deepEqual(linking('/guide/node#gone'), ['privacy.html: no anchor at /guide/node#gone'])
  assert.deepEqual(linking('#100%'), ['privacy.html: no anchor at /privacy#100%'])
})
