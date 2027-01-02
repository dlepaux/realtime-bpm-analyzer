// The analytics contract in a real browser: what gtag.js actually sends, read off the
// wire. Unit tests prove the catalogue and the gate; only this proves that a hit carries exactly
// an event's own params (no stale values from the event before, the GTM failure) and that each
// page sends exactly one page_view.
//
// It never sends a real hit. Every request to Google's collect endpoints is captured and answered
// here with an empty 204, every other outside request is aborted, the only one let through is the
// gtag.js script itself, and the browser resolves Google Analytics' hosts to this machine besides, so a request the
// interception missed still goes nowhere. The site is served under its production hostname (the
// only one analytics loads on) from a local server, by answering those requests in the test.
//
// gtag.js comes from Google with the data stream's live settings, so the page_view counts hold
// only while the stream's enhanced measurement "page changes based on browser history events" is
// off, as the site requires (tools/analytics-loader.ts). If it is turned back on, this test fails.
//
// Run against a local site, dev or built (`vitepress preview`):
//     CONTRACT_BASE_URL=http://localhost:5189 npm run test:analytics-contract -w docs
// Puppeteer is a docs dev dependency (the library's browser tests use the same version); Chrome is
// launched muted.

import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import puppeteer, { type Browser, type HTTPRequest, type Page } from 'puppeteer'
import { EVENTS } from '../.vitepress/tools/analytics-events.ts'
import { GTAG_SRC } from '../.vitepress/tools/analytics-loader.ts'
import { PRODUCTION_HOST, SITE_URL } from '../.vitepress/tools/site-url.ts'

const BASE_URL = process.env.CONTRACT_BASE_URL
const NAVIGATION_TIMEOUT_MS = 90_000
// gtag.js batches events for a moment before it sends; this is well past that.
const HIT_TIMEOUT_MS = 15_000
// Once the expected hits arrived, how long to wait to be sure no extra one follows.
const QUIET_MS = 3_000

const GOOGLE_HOSTS = ['*.google-analytics.com', '*.analytics.google.com', '*.doubleclick.net', 'www.google.com']
const COLLECT = /google-analytics\.com|analytics\.google\.com|doubleclick\.net|\/g\/collect|\/collect\?/

type Hit = { readonly name: string; readonly location: string; readonly title: string; readonly referrer: string; readonly trafficType: string; readonly params: Readonly<Record<string, string>> }

const hits: Hit[] = []
const blocked: string[] = []
const pageErrors: string[] = []
let browser: Browser
let page: Page

/** The events in one GA4 request: shared params in the URL, one line per event in the body. */
function parseHits(url: string, body: string | undefined): Hit[] {
  const shared = new URL(url).searchParams
  // gtag.js ends each batched event's line with \r\n: split on \n alone, its last value kept the \r.
  const lines = body ? body.split(/\r?\n/).filter(Boolean) : ['']
  return lines.map((line) => {
    const all = new URLSearchParams(shared)
    for (const [key, value] of new URLSearchParams(line)) all.set(key, value)
    const params: Record<string, string> = {}
    for (const [key, value] of all) {
      const match = /^epn?\.(.+)$/.exec(key)
      if (match?.[1]) params[match[1]] = value
    }
    return { name: all.get('en') ?? '', location: all.get('dl') ?? '', title: all.get('dt') ?? '', referrer: all.get('dr') ?? '', trafficType: all.get('tt') ?? '', params }
  })
}

/** Serves a production-host request from the local site, so the page believes it is live. */
async function serveLocally(request: HTTPRequest): Promise<void> {
  const { pathname, search } = new URL(request.url())
  const response = await fetch(`${BASE_URL}${pathname}${search}`, { redirect: 'manual' })
  const headers = Object.fromEntries([...response.headers].filter(([name]) =>
    !['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(name)))
  await request.respond({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) })
}

async function route(request: HTTPRequest): Promise<void> {
  const url = request.url()
  if (new URL(url).hostname === PRODUCTION_HOST) return serveLocally(request).catch(() => request.abort())
  if (url.startsWith(GTAG_SRC)) return request.continue()
  // A beacon's body can be missing from postData(); fetchPostData() reads it back from the browser.
  if (COLLECT.test(url)) {
    hits.push(...parseHits(url, request.postData() ?? (await request.fetchPostData().catch(() => undefined))))
    // Answered as Google's collect endpoint answers, not aborted: gtag.js sends a failed hit again by
    // another transport, which counted every page_view twice on CI. The answer comes from
    // this test inside the browser, so the hit still never leaves the machine.
    return request.respond({ status: 204 })
  }
  blocked.push(url)
  return request.abort()
}

const pageViews = () => hits.filter((hit) => hit.name === 'page_view')
const eventsNamed = (name: string) => hits.filter((hit) => hit.name === name)

async function waitFor(what: string, done: () => boolean): Promise<void> {
  const until = Date.now() + HIT_TIMEOUT_MS
  while (!done()) {
    if (Date.now() > until) assert.fail(`timed out waiting for ${what}; hits: ${JSON.stringify(hits)}; blocked: ${blocked.join(' ')}`)
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  await new Promise((resolve) => setTimeout(resolve, QUIET_MS))
}

before(async () => {
  assert.ok(BASE_URL, 'Set CONTRACT_BASE_URL to the local site, for example http://localhost:5189')
  const rules = [PRODUCTION_HOST, ...GOOGLE_HOSTS].map((host) => `MAP ${host} 127.0.0.1`).join(', ')
  // GitHub's Ubuntu runners have no usable Chrome sandbox, as the library's browser tests found.
  const sandbox = process.env.CI ? ['--no-sandbox', '--disable-setuid-sandbox'] : []
  browser = await puppeteer.launch({ headless: true, args: ['--mute-audio', `--host-resolver-rules=${rules}`, ...sandbox] })
  page = await (await browser.createBrowserContext()).newPage()
  page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS)
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  // A built page that hydrates against the wrong element throws nothing, but loses its listeners and so its events.
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Hydration')) pageErrors.push(`${page.url()}: ${message.text()}`)
  })
  await page.setRequestInterception(true)
  page.on('request', (request) => void route(request))
})

after(async () => {
  await browser?.close()
})

test('one page_view on load', async () => {
  await page.goto(`${SITE_URL}/`, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS })
  await waitFor('the first page_view', () => pageViews().length >= 1)
  assert.equal(pageViews().length, 1, JSON.stringify(pageViews()))
})

test('an in-site navigation between docs pages sends exactly one more page_view, and one on the way back', async () => {
  const before = pageViews().length
  await page.goto(`${SITE_URL}/guide/getting-started`, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS })
  await waitFor('the guide page_view', () => pageViews().length > before)
  const landing = pageViews().at(-1)!

  await page.click('.pager-link.next[href="/guide/core-concepts"]')
  await waitFor('the next guide page_view', () => pageViews().length >= before + 2)
  assert.equal(pageViews().length, before + 2, JSON.stringify(pageViews()))
  const next = pageViews().at(-1)!
  assert.match(next.location, /\/guide\/core-concepts$/)
  // The router changes the address before it renders the page: the hit must still carry the new title.
  assert.match(next.title, /^Core Concepts/)
  assert.equal(next.referrer, landing.location)

  await page.goBack()
  await waitFor('the page_view of the way back', () => pageViews().length >= before + 3)
  assert.equal(pageViews().length, before + 3, JSON.stringify(pageViews()))
  assert.match(pageViews().at(-1)!.referrer, /\/guide\/core-concepts$/)
})

/** Loads a page fresh, then runs `act`, and returns how many page_views the whole visit sent. */
async function pageViewsOfVisit(path: string, act: () => Promise<void> = async () => {}): Promise<number> {
  const before = pageViews().length
  await page.goto(`${SITE_URL}${path}`, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS })
  await waitFor(`the page_view of ${path}`, () => pageViews().length > before)
  await act()
  await new Promise((resolve) => setTimeout(resolve, QUIET_MS))
  return pageViews().length - before
}

// The other ways VitePress rewrites the address without a new page.
test('a jump to a heading on the same page is not a page_view', async () => {
  const count = await pageViewsOfVisit('/guide/getting-started', async () => {
    await page.click('a.header-anchor')
    await page.waitForFunction(() => location.hash.length > 1)
  })
  assert.equal(count, 1, JSON.stringify(pageViews().slice(-3)))
})

test('an old .html address is one page_view, though the router rewrites it', async () => {
  const count = await pageViewsOfVisit('/guide/node.html')
  assert.equal(count, 1, JSON.stringify(pageViews().slice(-3)))
})

// The GA4 internal traffic filter drops the hits that carry traffic_type=internal, so the owner's
// flag has to reach the wire, and every other visit has to go out unmarked.
test('a visit is unmarked, and a flagged browser marks every hit internal', async () => {
  assert.deepEqual(hits.filter((hit) => hit.trafficType !== ''), [], 'an unflagged visit went out marked')
  await page.evaluate(() => localStorage.setItem('rba:internal', '1'))
  try {
    const before = hits.length
    await pageViewsOfVisit('/guide/node')
    // Leaving the page before sends its user_engagement, unmarked: it belongs to the visit before.
    const flagged = hits.slice(before).filter((hit) => hit.location.endsWith('/guide/node'))
    assert.ok(flagged.length > 0)
    assert.deepEqual(flagged.filter((hit) => hit.trafficType !== 'internal'), [], JSON.stringify(flagged))
  } finally {
    await page.evaluate(() => localStorage.removeItem('rba:internal'))
  }
})

test('a click on the star button carries exactly its own params', async () => {
  await pageViewsOfVisit('/guide/getting-started')
  // The link opens GitHub in a new tab, which this test must not do.
  await page.$eval('.gh-star__button', (link) => link.addEventListener('click', (event) => event.preventDefault()))
  await page.click('.gh-star__button')
  await waitFor('github_star_clicked', () => eventsNamed('github_star_clicked').length >= 1)
  assert.deepEqual(eventsNamed('github_star_clicked').map((hit) => hit.params), [{ variant: 'block', placement: 'getting_started_end' }])
})

/** What the words about Tessarel sent since the mark: the event, the page it was on and its own params. */
const tessarelHits = (mark: number) => hits.slice(mark)
  .filter((hit) => hit.name.startsWith('bpm_tessarel_'))
  .map((hit) => [hit.name, new URL(hit.location).pathname, hit.params])
const tessarelParamsOf = (group: string) => ({ placement: 'tessarel_top', page_group: group, page_version: 'music_apps_a_blue' })
const showTessarel = () => page.$eval('.tessarel-note', (note) => note.scrollIntoView({ block: 'center' }))

test('the words about Tessarel are seen once per page view, the next page inside the site included', async () => {
  const mark = hits.length
  await pageViewsOfVisit('/guide/cli')
  await showTessarel()
  await waitFor('bpm_tessarel_seen', () => tessarelHits(mark).length >= 1)
  // Away and back: the first sighting was the only one, as the last line of this test holds.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await showTessarel()

  // The router swaps the page without a load, so the next page's words have to count by themselves.
  await page.click('.pager-link.next[href="/guide/mcp"]')
  await page.waitForFunction(() => document.querySelector('.tessarel-note a')?.getAttribute('href')?.includes('utm_content=mcp-'))
  await showTessarel()
  await waitFor('bpm_tessarel_seen on the next page', () => tessarelHits(mark).length >= 2)
  assert.deepEqual(tessarelHits(mark), [
    ['bpm_tessarel_seen', '/guide/cli', tessarelParamsOf('cli')],
    ['bpm_tessarel_seen', '/guide/mcp', tessarelParamsOf('mcp')],
  ])
})

test('a click and a middle click on the link about Tessarel count once each, and a right click does not', async () => {
  await pageViewsOfVisit('/guide/cli')
  await showTessarel()
  // The link opens another site in a new tab, which this test must not do.
  await page.$eval('.tessarel-note a', (link) => {
    for (const type of ['click', 'auxclick', 'contextmenu']) link.addEventListener(type, (event) => event.preventDefault())
  })
  const clicked = ['bpm_tessarel_clicked', '/guide/cli', tessarelParamsOf('cli')]
  const mark = hits.length
  const clicks = () => tessarelHits(mark).filter(([name]) => name === 'bpm_tessarel_clicked')
  // The right click first: had it counted, its hit would be there with the middle click's.
  await page.click('.tessarel-note a', { button: 'right' })
  await page.click('.tessarel-note a', { button: 'middle' })
  await waitFor('the middle click', () => clicks().length >= 1)
  assert.deepEqual(clicks(), [clicked])
  await page.click('.tessarel-note a')
  await waitFor('the click', () => clicks().length >= 2)
  assert.deepEqual(clicks(), [clicked, clicked])
})

// Nothing to do with analytics: it is here because this is the one test with a browser on the built site.
test('on a phone with large text, the words about Tessarel hold their link, and the page does not scroll sideways', async () => {
  const usual = page.viewport()
  await page.setViewport({ width: 360, height: 800 })
  try {
    await page.goto(`${SITE_URL}/guide/cli`, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS })
    await page.addStyleTag({ content: 'html { font-size: 32px }' })
    const { panel, link, pageWidth } = await page.$eval('.tessarel-note', (note) => {
      const sides = (element: Element) => { const { left, right } = element.getBoundingClientRect(); return { left, right } }
      return { panel: sides(note), link: sides(note.querySelector('a')!), pageWidth: document.documentElement.scrollWidth }
    })
    assert.ok(link.left >= panel.left && link.right <= panel.right, JSON.stringify({ panel, link }))
    assert.equal(pageWidth, 360)
  } finally {
    await page.setViewport(usual)
  }
})

// What GA4 and its enhanced measurement send by themselves, with params of their own.
const COLLECTED_BY_GA = new Set(['page_view', 'user_engagement', 'scroll', 'click', 'file_download', 'form_start', 'form_submit', 'view_search_results'])

test('every event sent is in the catalogue, with declared params only, and nothing broke the page', () => {
  const catalogue: Record<string, readonly string[]> = EVENTS
  const ours = new Set(Object.values(catalogue).flat())
  for (const hit of hits) {
    // The website privacy page says that every event carries the page's address.
    assert.equal(new URL(hit.location).hostname, PRODUCTION_HOST, hit.name)
    if (COLLECTED_BY_GA.has(hit.name)) {
      // A stale value would show here too: none of the site's params belongs on GA's own events.
      for (const key of Object.keys(hit.params)) assert.ok(!ours.has(key), `${hit.name} carries ${key}`)
      continue
    }
    const declared = catalogue[hit.name]
    assert.ok(declared, `${hit.name} is not in the catalogue`)
    for (const key of Object.keys(hit.params)) assert.ok(declared.includes(key), `${hit.name}.${key} is not declared`)
  }
  assert.deepEqual(pageErrors, [])
})
