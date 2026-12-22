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
import { EVENTS, type EventSpec } from '../.vitepress/tools/analytics-events.ts'
import { HOUSE_AD_CONFIG } from '../.vitepress/tools/house-ad-config.ts'
import { houseAdOn } from '../.vitepress/tools/house-ad.ts'
import { GTAG_SRC } from '../.vitepress/tools/analytics-loader.ts'
import { PRODUCTION_HOST, SITE_URL } from '../.vitepress/tools/site-url.ts'
import { APP_ORIGIN } from '../.vitepress/tools/toolbox-entry.ts'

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
/** Requests for the musician app's origin, answered with a stub page so a click into it completes. */
const appRequests: string[] = []
/** Requests for the house ad's destination, answered the same way. */
const adRequests: string[] = []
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
  if (new URL(url).origin === APP_ORIGIN) {
    appRequests.push(url)
    return request.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><title>App stub</title>' })
  }
  if (HOUSE_AD_CONFIG.destination && new URL(url).origin === new URL(HOUSE_AD_CONFIG.destination).origin) {
    adRequests.push(url)
    return request.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Product stub</title>' })
  }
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
  await page.waitForSelector('.bpm-source-btn')
  await waitFor('the first page_view', () => pageViews().length >= 1)
  assert.equal(pageViews().length, 1, JSON.stringify(pageViews()))
})

test('a hit carries exactly its own params, and none from the event before', async () => {
  const buttons = await page.$$('.bpm-source-btn')
  await buttons[2]?.click()
  await waitFor('bpm_tab_change', () => eventsNamed('bpm_tab_change').length >= 1)
  assert.deepEqual(eventsNamed('bpm_tab_change').map((hit) => hit.params), [{ mode: 'stream' }])

  await page.type('#bpm-stream-url', 'https://www.youtube.com/watch?v=abc')
  await waitFor('bpm_link_detected', () => eventsNamed('bpm_link_detected').length >= 1)
  // `mode` was set by the event before: under GTM it rode along on this one too.
  assert.deepEqual(eventsNamed('bpm_link_detected').map((hit) => hit.params), [{ platform: 'youtube' }])
})

// The musician pages always load as a new document (tools/musician-pages.ts): the tool's page_view
// is the config's on the new page, and the click's event still leaves as the home unloads.
test('a click to a musician page sends its event, then exactly one page_view from the new document', async () => {
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('.home-tool-tile[href="/tap-tempo"]')])
  await waitFor('the tool page_view', () => pageViews().length >= 2)
  assert.deepEqual(eventsNamed('bpm_home_tool_clicked').map((hit) => hit.params), [{ tool: 'tap-tempo' }])
  assert.equal(pageViews().length, 2, JSON.stringify(pageViews()))
  assert.match(pageViews()[1]!.location, /\/tap-tempo$/)
  assert.match(pageViews()[1]!.title, /^Tap Tempo/)
  // Its referrer is the page left, not the outside referrer of the landing page.
  assert.equal(pageViews()[1]!.referrer, pageViews()[0]!.location)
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

// The other ways VitePress and the tools rewrite the address without a new page (review of #362).
test('a tempo written into the address is not a page_view', async () => {
  const count = await pageViewsOfVisit('/bpm-to-frames', async () => {
    await page.waitForSelector('.bpm-input')
    await page.click('.bpm-input', { count: 3 })
    await page.type('.bpm-input', '128')
    await page.waitForFunction(() => location.search.includes('bpm=128'))
  })
  assert.equal(count, 1, JSON.stringify(pageViews().slice(-3)))
})

test('a jump to a heading on the same page is not a page_view', async () => {
  const count = await pageViewsOfVisit('/guide/getting-started', async () => {
    await page.click('a.header-anchor')
    await page.waitForFunction(() => location.hash.length > 1)
  })
  assert.equal(count, 1, JSON.stringify(pageViews().slice(-3)))
})

test('an old .html address is one page_view, under its clean address', async () => {
  const count = await pageViewsOfVisit('/tap-tempo.html')
  assert.equal(count, 1, JSON.stringify(pageViews().slice(-3)))
})

// The GA4 internal traffic filter drops the hits that carry traffic_type=internal, so the owner's
// flag has to reach the wire, and every other visit has to go out unmarked.
test('a visit is unmarked, and a flagged browser marks every hit internal', async () => {
  assert.deepEqual(hits.filter((hit) => hit.trafficType !== ''), [], 'an unflagged visit went out marked')
  await page.evaluate(() => localStorage.setItem('rba:internal', '1'))
  try {
    const before = hits.length
    await pageViewsOfVisit('/tap-tempo')
    // Leaving the page before sends its user_engagement, unmarked: it belongs to the visit before.
    const flagged = hits.slice(before).filter((hit) => hit.location.endsWith('/tap-tempo'))
    assert.ok(flagged.length > 0)
    assert.deepEqual(flagged.filter((hit) => hit.trafficType !== 'internal'), [], JSON.stringify(flagged))
  } finally {
    await page.evaluate(() => localStorage.removeItem('rba:internal'))
  }
})

// The BPM tool's first sighting, with a real IntersectionObserver: once per page view,
// whether the tool sits on the first screen or a scroll brings it in.
const DESKTOP = { width: 1280, height: 800 }
// A phone on its side: the tool's input area starts below its first screen.
const PHONE_LANDSCAPE = { width: 844, height: 390, isMobile: true, hasTouch: true }
const DEFAULT_VIEWPORT = { width: 800, height: 600 }

/** How much of the tool's input area is on screen, from 0 to 1. */
const toolBodyRatio = () => page.$eval('.bpm-tool-body', (body) => {
  const box = body.getBoundingClientRect()
  return Math.max(0, Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0)) / box.height
})

async function openFresh(path: string): Promise<number> {
  const mark = hits.length
  await page.goto(`${SITE_URL}${path}`, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS })
  await page.waitForSelector('.bpm-tool-body')
  await waitFor(`the page_view of ${path}`, () => hits.slice(mark).some((hit) => hit.name === 'page_view'))
  return mark
}

const toolSeenSince = (mark: number) => hits.slice(mark).filter((hit) => hit.name === 'bpm_tool_seen').map((hit) => hit.params)

test('the tool on the first screen is seen on load, once', async () => {
  await page.setViewport(DESKTOP)
  try {
    const mark = await openFresh('/')
    assert.ok(await toolBodyRatio() >= 0.5, 'the tool should start on the first screen at this size')
    await page.evaluate(() => window.scrollBy(0, 400))
    await page.evaluate(() => window.scrollTo(0, 0))
    await new Promise((resolve) => setTimeout(resolve, QUIET_MS))
    assert.deepEqual(toolSeenSince(mark), [{ page: 'home', seen_on: 'load' }])
  } finally {
    await page.setViewport(DEFAULT_VIEWPORT)
  }
})

test('the tool below the first screen is seen only once a scroll brings it in', async () => {
  await page.setViewport(PHONE_LANDSCAPE)
  try {
    const mark = await openFresh('/video-bpm')
    assert.ok(await toolBodyRatio() < 0.5, 'the tool should start below the first screen at this size')
    assert.deepEqual(toolSeenSince(mark), [], 'seen before it was on screen')

    await page.$eval('.bpm-tool-body', (body) => body.scrollIntoView({ block: 'center' }))
    await waitFor('bpm_tool_seen', () => toolSeenSince(mark).length >= 1)
    // Away and back: the first sighting was the only one.
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.$eval('.bpm-tool-body', (body) => body.scrollIntoView({ block: 'center' }))
    await new Promise((resolve) => setTimeout(resolve, QUIET_MS))
    assert.deepEqual(toolSeenSince(mark), [{ page: 'video-bpm', seen_on: 'scroll' }])
  } finally {
    await page.setViewport(DEFAULT_VIEWPORT)
  }
})

// The way into the musician app. The click leaves the page in the same tab, so its hit has
// to go out as the page unloads: the app's origin answers with a stub page, so the navigation
// completes and the old page really unloads. The address the browser asks for is the link's own
// path with nothing added but `_gl`: GA4's cross-domain linker, which the data stream's "Configure
// your domains" turns on and gtag.js adds at click time. A UTM or anything else fails here.
test('opening the toolbox sends where the entry sits, and nothing else, as the page leaves', async () => {
  await page.setViewport(DESKTOP)
  try {
    const mark = await openFresh('/video-bpm')
    const href = await page.$eval('.toolbox-entry.is-nav', (link) => link.getAttribute('href'))
    assert.equal(href, `${APP_ORIGIN}/video-bpm`)
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('.toolbox-entry.is-nav')])
    assert.equal(new URL(page.url()).origin, APP_ORIGIN, 'the click should have left for the app')
    assert.equal(appRequests.length, 1, appRequests.join(' '))
    const opened = new URL(appRequests[0] ?? '')
    assert.equal(`${opened.origin}${opened.pathname}`, href)
    assert.deepEqual([...opened.searchParams.keys()].filter((key) => key !== '_gl'), [], opened.search)
    assert.equal(opened.hash, '')
    const clicks = () => hits.slice(mark).filter((hit) => hit.name === 'app_link_clicked')
    await waitFor('app_link_clicked', () => clicks().length >= 1)
    assert.deepEqual(clicks().map((hit) => hit.params), [{ placement: 'app_nav' }])
  } finally {
    await page.setViewport(DEFAULT_VIEWPORT)
  }
})

// The house ad's A/B test (tools/house-ad-pick.ts). Off, verify-house-ad.ts holds that no page has a box.
const HOUSE_AD_OFF = !houseAdOn(HOUSE_AD_CONFIG) && 'the house ad is switched off'
const adEvents = (mark: number) => hits.slice(mark)
  .filter((hit) => hit.name.startsWith('house_ad_') && hit.params.page_group === 'home')
  .map((hit) => [hit.name, hit.params])
/** The boxes a visitor sees: the utm_content of each link that is not hidden. */
const shownBoxes = () => page.$$eval('.house-ad-slot a', (links) =>
  links.filter((link) => link.checkVisibility()).map((link) => new URL((link as HTMLAnchorElement).href).searchParams.get('utm_content')))
const scrollToBox = () => page.$$eval('.house-ad-slot', (slots) =>
  slots.find((slot) => slot.checkVisibility())?.scrollIntoView({ block: 'center' }))

// The one way a home or tool page opens without a full load is Back from a docs page: a new page view, so
// a new draw. The visit draws A, then B, and each box is counted once, under its own name.
test('the home shows, counts and links only the box drawn, and Back draws again', { skip: HOUSE_AD_OFF }, async () => {
  type Drawn = Window & { draw?: number; sameDocument?: true }
  const { identifier } = await page.evaluateOnNewDocument(() => {
    const random = Math.random
    ;(window as Drawn).draw = 0.4999
    Math.random = () => (window as Drawn).draw ?? random()
  })
  await page.setViewport(DESKTOP)
  try {
    const mark = await openFresh('/')
    assert.deepEqual(await shownBoxes(), ['home-ad_section-wide'])
    const sectionParams = { placement: 'ad_section', page_group: 'home', creative: 'wide' }
    await scrollToBox()
    await waitFor('the view of box A', () => adEvents(mark).length >= 1)
    // Away and back: still one view.
    await page.evaluate(() => window.scrollTo(0, 0))
    await scrollToBox()
    await page.evaluate(() => { (window as Drawn).sameDocument = true })
    await page.$eval('.vp-doc a[href^="/guide/"]', (link) => (link as HTMLElement).click())
    await page.waitForSelector('.house-ad.is-ad_aside, .house-ad.is-ad_inline')

    await page.evaluate(() => { (window as Drawn).draw = 0.5 })
    await page.goBack()
    await page.waitForSelector('.house-ad-slot')
    assert.equal(await page.evaluate(() => (window as Drawn).sameDocument), true, 'Back loaded a new document')
    assert.deepEqual(await shownBoxes(), ['home-ad_tool-wide'])
    await scrollToBox()
    await waitFor('the view of box B', () => adEvents(mark).length >= 2)
    const toolParams = { ...sectionParams, placement: 'ad_tool' }
    assert.deepEqual(adEvents(mark), [['house_ad_view', sectionParams], ['house_ad_view', toolParams]])

    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('.house-ad-slot--ad_tool a')])
    const opened = adRequests.map((url) => Object.fromEntries(new URL(url).searchParams))
    assert.deepEqual(opened.map(({ utm_content, utm_medium }) => [utm_medium, utm_content]), [['house_ad', 'home-ad_tool-wide']])
    await waitFor('house_ad_click', () => adEvents(mark).length >= 3)
    assert.deepEqual(adEvents(mark).slice(2), [['house_ad_click', toolParams]])
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier)
    await page.setViewport(DEFAULT_VIEWPORT)
  }
})

test('without JavaScript the home shows box A', { skip: HOUSE_AD_OFF }, async () => {
  await page.setJavaScriptEnabled(false)
  try {
    await page.goto(`${SITE_URL}/`, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS })
    assert.deepEqual(await shownBoxes(), ['home-ad_section-wide'])
  } finally {
    await page.setJavaScriptEnabled(true)
  }
})

// What GA4 and its enhanced measurement send by themselves, with params of their own.
const COLLECTED_BY_GA = new Set(['page_view', 'user_engagement', 'scroll', 'click', 'file_download', 'form_start', 'form_submit', 'view_search_results'])

test('every event sent is in the catalogue, with declared params only, and nothing broke the page', () => {
  const ours = new Set(Object.values(EVENTS as Record<string, EventSpec>).flatMap((spec) => Object.keys(spec.params)))
  for (const hit of hits) {
    // The website privacy page says that every event carries the page's address.
    assert.equal(new URL(hit.location).hostname, PRODUCTION_HOST, hit.name)
    if (COLLECTED_BY_GA.has(hit.name)) {
      // A stale value would show here too: none of the site's params belongs on GA's own events.
      for (const key of Object.keys(hit.params)) assert.ok(!ours.has(key), `${hit.name} carries ${key}`)
      continue
    }
    const spec = (EVENTS as Record<string, EventSpec>)[hit.name]
    assert.ok(spec, `${hit.name} is not in the catalogue`)
    for (const key of Object.keys(hit.params)) assert.ok(Object.hasOwn(spec.params, key), `${hit.name}.${key} is not declared`)
  }
  assert.deepEqual(pageErrors, [])
})
