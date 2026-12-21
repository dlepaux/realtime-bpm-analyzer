// Run with `npm test`. The house ad: nothing renders until the config is complete and on, the link
// carries exactly the four UTM tags built from the closed sets, the events carry those names and
// never an address, and every box holds a fixed size so it never moves the page.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EVENTS, PARAMS, listedEvents } from '../.vitepress/tools/analytics-events.ts'
import { gateEvent } from '../.vitepress/tools/analytics-gate.ts'
import {
  HOUSE_AD_COPY_LIMITS,
  HOUSE_AD_CREATIVES,
  HOUSE_AD_EVENTS,
  HOUSE_AD_PAGE_GROUPS,
  HOUSE_AD_PLACEMENTS,
  docsPageGroupOf,
  houseAdAuxClickCounts,
  houseAdContent,
  houseAdFor,
  houseAdHref,
  houseAdOn,
  isHouseAdEvent,
  type HouseAdConfig,
} from '../.vitepress/tools/house-ad.ts'
import { HOUSE_AD_CONFIG } from '../.vitepress/tools/house-ad-config.ts'
import { houseAdProblems } from './house-ad-output.ts'

// Obviously fake: no real destination or copy is ever in this repository before the go.
const COPY = { label: 'Fake label', headline: 'Fake headline', line: 'Fake line.', cta: 'Fake action' }
const ON: HouseAdConfig = { enabled: true, destination: 'https://example.invalid/', campaign: 'fake_campaign', copy: { developer: COPY } }
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('the committed config is off, so no page shows a box', () => {
  assert.equal(houseAdOn(HOUSE_AD_CONFIG, 'developer'), false)
  for (const group of HOUSE_AD_PAGE_GROUPS) {
    assert.equal(houseAdFor(HOUSE_AD_CONFIG, 'developer', group, 'ad_aside', '200x200'), null)
  }
})

test('nothing renders while any part of the config is missing', () => {
  const cases: [string, HouseAdConfig][] = [
    ['switch off', { ...ON, enabled: false }],
    ['no destination', { ...ON, destination: null }],
    ['empty destination', { ...ON, destination: '' }],
    ['no campaign', { ...ON, campaign: null }],
    ['no copy', { ...ON, copy: {} }],
    ['copy for the other audience only', { ...ON, copy: { musician: COPY } }],
    ['empty headline', { ...ON, copy: { developer: { ...COPY, headline: '' } } }],
    ['blank label', { ...ON, copy: { developer: { ...COPY, label: ' ' } } }],
    ['headline over its limit', { ...ON, copy: { developer: { ...COPY, headline: 'x'.repeat(HOUSE_AD_COPY_LIMITS.headline + 1) } } }],
    ['line over its limit', { ...ON, copy: { developer: { ...COPY, line: 'x'.repeat(HOUSE_AD_COPY_LIMITS.line + 1) } } }],
    ['http destination', { ...ON, destination: 'http://example.invalid/' }],
    ['not a URL', { ...ON, destination: 'example.invalid' }],
    ['credentials in the URL', { ...ON, destination: 'https://user:pass@example.invalid/' }],
    ['a campaign that is not a slug', { ...ON, campaign: 'https://example.invalid/' }],
  ]
  for (const [why, config] of cases) {
    assert.equal(houseAdFor(config, 'developer', 'guide', 'ad_aside', '200x200'), null, why)
    // The same test gates the privacy page's event list, so it never lists events left unsent.
    assert.equal(houseAdOn(config, 'developer'), false, why)
  }
  assert.equal(houseAdOn(ON, 'developer'), true)
  const atLimits = Object.fromEntries(Object.entries(HOUSE_AD_COPY_LIMITS).map(([key, max]) => [key, 'x'.repeat(max)]))
  assert.equal(houseAdOn({ ...ON, copy: { developer: { ...COPY, ...atLimits } } }, 'developer'), true, 'every line at its limit')
  assert.equal(houseAdFor(ON, 'developer', null, 'ad_aside', '200x200'), null, 'not a docs page')
  assert.equal(houseAdFor(ON, 'developer', '/guide/cli', 'ad_aside', '200x200'), null, 'a path is not a group')
})

test('a complete config gives the box with its closed-set names', () => {
  const ad = houseAdFor(ON, 'developer', 'cli', 'ad_inline', '300x250')
  assert.deepEqual(ad && { pageGroup: ad.pageGroup, placement: ad.placement, creative: ad.creative, copy: ad.copy }, {
    pageGroup: 'cli', placement: 'ad_inline', creative: '300x250', copy: COPY,
  })
})

test('the link carries the four UTM tags, utm_content from the closed sets only', () => {
  const ad = houseAdFor({ ...ON, destination: 'https://example.invalid/join?ref=x#waitlist' }, 'developer', 'guide', 'ad_aside', '200x200')
  assert.ok(ad)
  const url = new URL(ad.href)
  assert.equal(url.origin + url.pathname + url.hash, 'https://example.invalid/join#waitlist')
  assert.deepEqual([...url.searchParams], [
    ['ref', 'x'],
    ['utm_source', 'realtime-bpm-analyzer.com'],
    ['utm_medium', 'house_ad'],
    ['utm_campaign', 'fake_campaign'],
    ['utm_content', 'guide-ad_aside-200x200'],
  ])
  // A destination's own UTM tags are replaced, never doubled.
  const tagged = new URL(houseAdHref('https://example.invalid/?utm_medium=other&utm_content=x', 'fake_campaign', 'api-ad_rail-300x600')!)
  assert.deepEqual(tagged.searchParams.getAll('utm_medium'), ['house_ad'])
  assert.deepEqual(tagged.searchParams.getAll('utm_content'), ['api-ad_rail-300x600'])
})

test('utm_content refuses anything outside the closed sets', () => {
  for (const group of HOUSE_AD_PAGE_GROUPS) {
    for (const placement of HOUSE_AD_PLACEMENTS) {
      for (const creative of HOUSE_AD_CREATIVES) {
        assert.equal(houseAdContent(group, placement, creative), `${group}-${placement}-${creative}`)
      }
    }
  }
  assert.equal(houseAdContent('/guide/getting-started', 'ad_aside', '200x200'), null)
  assert.equal(houseAdContent('guide', 'sidebar', '200x200'), null)
  assert.equal(houseAdContent('guide', 'ad_aside', '728x90'), null)
  // Placements and creatives hold no hyphen, so a group is read back from utm_content without doubt.
  for (const name of [...HOUSE_AD_PLACEMENTS, ...HOUSE_AD_CREATIVES]) assert.doesNotMatch(name, /-/)
})

test('the docs pages map to their group, every other page to none', () => {
  const cases: [string, string | null][] = [
    ['/guide/getting-started', 'guide'],
    ['/guide/getting-started.html', 'guide'],
    ['/guide/cli', 'cli'],
    ['/guide/cli.html', 'cli'],
    ['/guide/mcp', 'mcp'],
    ['/api/', 'api'],
    ['/api/functions/createRealtimeBpmAnalyzer', 'api'],
    ['/examples/react', 'examples'],
    ['/', null],
    ['/metronome', null],
    ['/extension/', null],
    ['/website-privacy', null],
    ['/privacy', null],
    ['/guide/', null],
    ['/guidelines', null],
  ]
  for (const [path, group] of cases) assert.equal(docsPageGroupOf(path), group, path)
})

test('both events are in the catalogue with the three names, required, and no address', () => {
  assert.deepEqual([...HOUSE_AD_EVENTS].sort(), ['house_ad_click', 'house_ad_view'])
  for (const name of HOUSE_AD_EVENTS) {
    const spec = (EVENTS as Record<string, { params: Record<string, string> }>)[name]
    assert.ok(spec, name)
    assert.deepEqual(spec.params, { placement: 'required', page_group: 'required', creative: 'required' }, name)
  }
  assert.deepEqual(PARAMS.page_group.values, HOUSE_AD_PAGE_GROUPS)
  assert.deepEqual(PARAMS.creative.values, HOUSE_AD_CREATIVES)
  for (const placement of HOUSE_AD_PLACEMENTS) assert.ok((PARAMS.placement.values as readonly string[]).includes(placement), placement)
})

test('the gate passes a box\'s params and refuses an address in any of them', () => {
  const params = { placement: 'ad_aside', page_group: 'guide', creative: '200x200' }
  assert.deepEqual(gateEvent('house_ad_view', params), { params, problems: [] })
  const sneaked = gateEvent('house_ad_click', { ...params, page_group: '/guide/getting-started', page_location: 'https://example.invalid/' })
  assert.equal(sneaked.params.page_group, 'invalid')
  assert.ok(!('page_location' in sneaked.params))
  assert.ok(sneaked.problems.length >= 2)
})

test('the privacy page lists the box\'s events only while it is on', () => {
  const off = listedEvents(false).map((event) => event.name)
  const on = listedEvents(true).map((event) => event.name)
  for (const name of HOUSE_AD_EVENTS) {
    assert.ok(!off.includes(name), name)
    assert.ok(on.includes(name), name)
  }
  assert.deepEqual(on.filter((name) => !isHouseAdEvent(name)), off)
  assert.match(read('../.vitepress/components/AnalyticsEventList.vue'), /listedEvents\(houseAdOn\(HOUSE_AD_CONFIG, 'developer'\)\)/)
})

test('every box holds a fixed size, its name, in CSS: reserved before any copy loads (CLS 0)', () => {
  const css = read('../.vitepress/components/HouseAd.vue')
  assert.match(css, /\.house-ad \{[^}]*overflow: hidden;[^}]*contain: strict;/)
  for (const creative of ['200x200', '300x250']) {
    const [width, height] = creative.split('x')
    const rule = new RegExp(`\\.house-ad\\.is-${creative} \\{[^}]*width: ${width}px;[^}]*height: ${height}px;`)
    assert.match(css, rule, creative)
  }
  // In the prerendered HTML, never mounted after hydration: no ClientOnly, no onMounted gate.
  assert.doesNotMatch(css, /ClientOnly|onMounted/)
})

test('switched off, the layout passes the theme no house ad slot at all', () => {
  const layout = read('../.vitepress/theme/Layout.vue')
  assert.match(layout, /v-if="houseAdHere"\s+#aside-top/)
  assert.match(layout, /v-if="houseAdHere"\s+#doc-footer-before/)
  assert.match(layout, /const houseAd = houseAdOn\(HOUSE_AD_CONFIG, 'developer'\)/)
  assert.match(layout, /houseAd && docsPageGroupOf\(route\.path\) !== null/)
})

test('the built pages: off, none carries a box; on, only the docs pages do', () => {
  const box = '<aside class="house-ad is-ad_aside is-200x200"><a href="https://example.invalid/?utm_medium=house_ad">x</a></aside>'
  const site: Record<string, string> = {
    'index.html': '<main>home</main>',
    'guide/cli.html': `<main>${box}</main>`,
    'tools/metronome.html': '<main>tool</main>',
    'assets/app.js': 'class="house-ad"',
  }
  const output = (pages: Record<string, string>, on: boolean) =>
    houseAdProblems({ on, paths: Object.keys(pages), read: (path) => pages[path] ?? '' })
  assert.deepEqual(output({ ...site, 'guide/cli.html': '<main>guide</main>' }, false), [])
  assert.deepEqual(output(site, true), [])
  assert.deepEqual(output(site, false), ['guide/cli.html: carries a house ad while it is switched off'])
  assert.deepEqual(output({ ...site, 'tools/metronome.html': box }, true), ['tools/metronome.html: carries a house ad, but it is not a docs page'])
  assert.deepEqual(output({ 'assets/app.js': '' }, false), ['no HTML page in the build'])
  assert.deepEqual(output({ ...site, 'guide/cli.html': '<main>guide</main>' }, true), ['switched on, yet no docs page carries a house ad'])
})

test('a middle click counts as a click, a right click does not, and the box wires the rule', () => {
  assert.equal(houseAdAuxClickCounts(1), true)
  assert.equal(houseAdAuxClickCounts(2), false)
  const box = read('../.vitepress/components/HouseAd.vue')
  assert.match(box, /@click="params && track\('house_ad_click', params\)"/)
  assert.match(box, /@auxclick="\(event: MouseEvent\) => houseAdAuxClickCounts\(event\.button\) && params && track\('house_ad_click', params\)"/)
})
