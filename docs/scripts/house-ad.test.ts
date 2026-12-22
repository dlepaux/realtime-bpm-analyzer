// Run with `npm test`. The house ad: nothing renders until the config is complete and on, the link
// carries exactly the four UTM tags built from the closed sets, the events carry those names and
// never an address, every box holds a fixed size so it never moves the page, and the A/B test draws its
// two halves. The boxes themselves are the build's to fetch (house-ad-files.test.ts). That a page shows, counts and
// links only the drawn box is analytics-contract.e2e.ts's, in a real browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { EVENTS, PARAMS, listedEvents } from '../.vitepress/tools/analytics-events.ts'
import { gateEvent } from '../.vitepress/tools/analytics-gate.ts'
import {
  HOUSE_AD_CREATIVES,
  HOUSE_AD_EVENTS,
  HOUSE_AD_PAGE_GROUPS,
  HOUSE_AD_PLACEMENTS,
  docsPageGroupOf,
  houseAdAuxClickCounts,
  houseAdContent,
  houseAdFontPreload,
  houseAdFor,
  houseAdHref,
  houseAdMarkup,
  houseAdOn,
  isHouseAdEvent,
  musicianPageGroupOf,
  type HouseAdConfig,
} from '../.vitepress/tools/house-ad.ts'
import { HOUSE_AD_BOXES, HOUSE_AD_CONFIG } from '../.vitepress/tools/house-ad-config.ts'
import { houseAdPickHead, houseAdPickSnippet, houseAdVariant, pickHouseAd, type HouseAdVariant } from '../.vitepress/tools/house-ad-pick.ts'
import { freeTools } from '../.vitepress/tools/tool-list.ts'
import { houseAdProblems } from './house-ad-output.ts'

// A fake destination, so these hold whether the committed switch is on or off.
const ON: HouseAdConfig = { enabled: true, destination: 'https://example.invalid/', campaign: 'fake_campaign' }
const SIZES = ['200x200', '300x250'] as const
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('the committed config is on, leads to the waitlist campaign and names a version of the boxes', () => {
  assert.equal(houseAdOn(HOUSE_AD_CONFIG), true)
  assert.deepEqual(HOUSE_AD_CONFIG, { enabled: true, destination: 'https://tessarel.io/', campaign: 'tessarel_waitlist' })
  assert.ok(HOUSE_AD_BOXES)
})

test('nothing renders while any part of the config is missing', () => {
  const cases: [string, HouseAdConfig][] = [
    ['switch off', { ...ON, enabled: false }],
    ['no destination', { ...ON, destination: null }],
    ['empty destination', { ...ON, destination: '' }],
    ['no campaign', { ...ON, campaign: null }],
    ['http destination', { ...ON, destination: 'http://example.invalid/' }],
    ['not a URL', { ...ON, destination: 'example.invalid' }],
    ['credentials in the URL', { ...ON, destination: 'https://user:pass@example.invalid/' }],
    ['a campaign that is not a slug', { ...ON, campaign: 'https://example.invalid/' }],
  ]
  for (const [why, config] of cases) {
    assert.equal(houseAdFor(config, 'guide', 'ad_aside', '200x200'), null, why)
    // The same test gates the privacy page's event list, so it never lists events left unsent.
    assert.equal(houseAdOn(config), false, why)
  }
  assert.equal(houseAdOn(ON), true)
  assert.equal(houseAdFor(ON, null, 'ad_aside', '200x200'), null, 'not a docs page')
  assert.equal(houseAdFor(ON, '/guide/cli', 'ad_aside', '200x200'), null, 'a path is not a group')
})

test('a complete config gives the box with its closed-set names', () => {
  const ad = houseAdFor(ON, 'cli', 'ad_inline', '300x250')
  assert.deepEqual(ad && { pageGroup: ad.pageGroup, placement: ad.placement, creative: ad.creative }, {
    pageGroup: 'cli', placement: 'ad_inline', creative: '300x250',
  })
})

test('the link carries the four UTM tags, utm_content from the closed sets only', () => {
  const ad = houseAdFor({ ...ON, destination: 'https://example.invalid/join?ref=x#waitlist' }, 'guide', 'ad_aside', '200x200')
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
  const tagged = new URL(houseAdHref('https://example.invalid/?utm_medium=other&utm_content=x', 'fake_campaign', 'api-ad_inline-300x250')!)
  assert.deepEqual(tagged.searchParams.getAll('utm_medium'), ['house_ad'])
  assert.deepEqual(tagged.searchParams.getAll('utm_content'), ['api-ad_inline-300x250'])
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

test('the home and each free tool are a group of their own, every other page is none', () => {
  for (const path of ['/', '/index', '/index.html']) assert.equal(musicianPageGroupOf(path), 'home', path)
  for (const { link } of freeTools()) {
    // A tool added to the site without a group would show no box and send nothing.
    assert.equal(musicianPageGroupOf(link), `tool-${link.slice(1)}`)
    assert.equal(musicianPageGroupOf(`${link}.html`), `tool-${link.slice(1)}`)
  }
  for (const path of ['/tools', '/metronome/', '/extension/', '/extension/index', '/website-privacy', '/guide/cli', '/api/', '/404']) {
    assert.equal(musicianPageGroupOf(path), null, path)
  }
})

/** A stand-in for <html>: its classes, and the one method the pick calls. */
function fakeRoot(...classes: string[]) {
  const set = new Set(classes)
  const classList = { toggle: (name: string, on: boolean) => { if (on) set.add(name); else set.delete(name) } }
  return { set, element: { classList } as unknown as Pick<Element, 'classList'> }
}

// The first page's draw is a script in the head, every later one the router's: the same halves for both.
const DRAWS: Record<string, (root: Pick<Element, 'classList'>, variant: HouseAdVariant, random: () => number) => void> = {
  'the head script': (root, variant, random) => runInNewContext(houseAdPickSnippet(variant), { document: { documentElement: root }, Math: { random } }),
  'a route change': pickHouseAd,
}

test('the A/B pick: A below one half, B from it on, whatever showed before; a review build keeps to its box', () => {
  for (const [name, draw] of Object.entries(DRAWS)) {
    for (const before of [[], ['house-ad-b']]) {
      for (const [variant, random, isB] of [['draw', 0, false], ['draw', 0.4999, false], ['draw', 0.5, true], ['draw', 0.9999, true], ['a', 0.9, false], ['b', 0.1, true]] as const) {
        const root = fakeRoot('dark', ...before)
        draw(root.element, variant, () => random)
        assert.deepEqual([...root.set].sort(), isB ? ['dark', 'house-ad-b'] : ['dark'], `${name}, ${variant}, ${random}`)
      }
    }
  }
})

test('the pick\'s setting is a build\'s own: unset it draws, a or b fixes it, anything else fails the build', () => {
  assert.equal(houseAdVariant(undefined), 'draw')
  assert.equal(houseAdVariant(''), 'draw')
  assert.equal(houseAdVariant('b'), 'b')
  assert.throws(() => houseAdVariant('B'), /HOUSE_AD_VARIANT is a or b/)
})

test('only the home and the tool pages draw in their head, and none while off', () => {
  assert.deepEqual(houseAdPickHead(ON, '/index', 'draw'), [['script', {}, houseAdPickSnippet('draw')]])
  assert.deepEqual(houseAdPickHead(ON, '/guide/cli', 'draw'), [])
  assert.deepEqual(houseAdPickHead({ ...ON, enabled: false }, '/index', 'draw'), [])
})

test('the home and every tool page hold box B after the links under the tool, then box A between two sections', () => {
  const layout = read('../.vitepress/theme/Layout.vue')
  // The hero, with the tool and the links under it, is the slot before this one.
  assert.match(layout, /<HomeHero \/>\s+<\/template>[^]*#home-features-before>\s+<HouseAdSlot\s+at="ad_tool"[^]*<HomeToolGrid \/>[^]*<HouseAdSlot\s+at="ad_section"[^>]*>\s+<\/template>/)
  for (const { link } of freeTools()) {
    const page = read(`..${link}.md`)
    assert.match(page, /<ToolboxEntry placement="app_below_tool" \/>\n\n<HouseAdSlot at="ad_tool" \/>\n\n## [^]*\n<HouseAdSlot at="ad_section" \/>\n\n## Frequently asked questions\n/, link)
    assert.equal(page.match(/<HouseAdSlot /g)?.length, 2, link)
  }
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
  assert.match(read('../.vitepress/components/AnalyticsEventList.vue'), /listedEvents\(houseAdOn\(HOUSE_AD_CONFIG\)\)/)
})

test('every docs box holds a fixed size, its name, in CSS: reserved before anything loads (CLS 0)', () => {
  const css = read('../.vitepress/components/HouseAd.vue')
  for (const creative of SIZES) {
    const [width, height] = creative.split('x')
    const rule = new RegExp(`\\.house-ad\\.is-${creative} \\{[^}]*width: ${width}px;[^}]*height: ${height}px;`)
    assert.match(css, rule, creative)
  }
  // In a column narrower than the box, at 320px, it reaches into both margins and not past the screen.
  assert.match(css, /\.house-ad\.is-ad_inline \{[^}]*margin: 32px min\(0px, calc\(\(100% - 300px\) \/ 2\)\);/)
  // In the prerendered HTML, never mounted after hydration: no ClientOnly, no onMounted gate.
  assert.doesNotMatch(css + read('../.vitepress/components/HouseAdSlot.vue'), /ClientOnly|onMounted/)
})

test('a box keeps its fetched markup and gets only our link, marked as an ad\'s, and each place shows its own box', () => {
  assert.equal(houseAdMarkup('<div><a class="x" href="https://old.invalid/" title="y">z</a></div>', 'https://new.invalid/?a=$&&b=2'),
    '<div><a class="x" href="https://new.invalid/?a=$&amp;&amp;b=2" rel="sponsored" title="y">z</a></div>')
  const component = read('../.vitepress/components/HouseAd.vue')
  assert.match(component, /v-html="houseAdMarkup\(BOX\[placement\]\.markup, ad\.href\)"/)
  for (const [place, name, file] of [['ad_aside', 'box200x200', '200x200'], ['ad_inline', 'box300x250', '300x250'], ['ad_section', 'boxWideA', 'wide-a'], ['ad_tool', 'boxWideB', 'wide-b']]) {
    assert.match(component, new RegExp(`${place}: \\{[^}]*markup: ${name},`), place)
    assert.ok(component.includes(`import ${name} from '../assets/house-ad/${file}.html?raw'`), place)
  }
})

test('a page with a box preloads its font, from this site; no other page does, nor any page while off', () => {
  const assets = ['/assets/inter-roman-latin.x.woff2', '/assets/archivo-ad.abc.woff2']
  assert.deepEqual(houseAdFontPreload(ON, '/guide/cli', assets),
    [['link', { rel: 'preload', href: '/assets/archivo-ad.abc.woff2', as: 'font', type: 'font/woff2', crossorigin: '' }]])
  assert.equal(houseAdFontPreload(ON, '/index', assets).length, 1)
  assert.deepEqual(houseAdFontPreload(ON, '/extension/index', assets), [])
  assert.deepEqual(houseAdFontPreload({ ...ON, enabled: false }, '/guide/cli', assets), [])
})

test('switched off, the build fetches nothing and reads an empty component in place of the boxes', () => {
  // The step itself, on and off, is house-ad-files.test.ts's.
  assert.match(read('../.vitepress/config.ts'), /plugins: \[.*\.\.\.houseAdFiles\(houseAdOn\(HOUSE_AD_CONFIG\), HOUSE_AD_FOLDER, takeHouseAd\)/)
  assert.match(read('../.vitepress/config.ts'), /houseAdOn\(HOUSE_AD_CONFIG\)\s+\? \[\]\s+: \[\{\s+find: [^\n]*HouseAd\(Slot\)\?[^\n]*\s+replacement: [^\n]*house-ad-off\.ts/)
})

test('switched off, the layout passes the theme no house ad slot at all', () => {
  const layout = read('../.vitepress/theme/Layout.vue')
  assert.match(layout, /v-if="houseAdHere"\s+#aside-top/)
  assert.match(layout, /v-if="houseAdHere"\s+#doc-footer-before/)
  assert.match(layout, /const houseAd = houseAdOn\(HOUSE_AD_CONFIG\)/)
  assert.match(layout, /houseAd && docsPageGroupOf\(route\.path\) !== null/)
})

test('the built pages: off, none carries a box; on, the docs pages do, and the home and the tools draw one of two', () => {
  const box = '<aside class="house-ad is-ad_aside is-200x200"><a href="https://example.invalid/?utm_medium=house_ad">x</a></aside>'
  const preload = '<link rel="preload" href="/assets/archivo-ad.abc.woff2" as="font">'
  const font = `<link rel="preload stylesheet" href="/assets/style.css" as="style">${preload}`
  const pick = '<script>document.documentElement.classList.toggle("house-ad-b",Math.random()>=.5);</script>'
  const wide = (content: string) => `<aside class="house-ad house-ad--x"><a href="https://example.invalid/?utm_medium=house_ad&amp;utm_content=${content}-wide">x</a></aside>`
  const pair = (group: string, head = font + pick) => `<head>${head}</head><main>${wide(`${group}-ad_tool`)}${wide(`${group}-ad_section`)}</main>`
  const site: Record<string, string> = {
    'index.html': pair('home'),
    'guide/cli.html': `${font}<main>${box}</main>`,
    'metronome.html': pair('tool-metronome'),
    'extension/index.html': '<main>extension</main>',
    'assets/app.js': 'class="house-ad"',
    'assets/style.css': '@font-face{src:url(/assets/archivo-ad.abc.woff2)}',
    'assets/archivo-ad.OFL.txt': 'licence',
  }
  const output = (pages: Record<string, string>, on: boolean) =>
    houseAdProblems({ on, paths: Object.keys(pages), read: (path) => pages[path] ?? '' })
  const off = 'carries a house ad while it is switched off'
  assert.deepEqual(output({ 'index.html': '<main>home</main>', 'guide/cli.html': '<main>guide</main>', 'assets/app.js': 'class="house-ad"' }, false), [])
  assert.deepEqual(output(site, true), [])
  assert.deepEqual(output(site, false), [`index.html: ${off}`, `guide/cli.html: ${off}`, `metronome.html: ${off}`])
  assert.deepEqual(output({ ...site, 'extension/index.html': font + box }, true), ['extension/index.html: carries a house ad, but is not a page that shows one'])
  // One place missing, the wrong page's link, and a build fixed to one box for a review.
  assert.deepEqual(output({ ...site, 'index.html': `<head>${font}${pick}</head>${wide('home-ad_tool')}` }, true),
    ['index.html: carries the boxes home-ad_tool-wide, not home-ad_tool-wide, home-ad_section-wide'])
  assert.deepEqual(output({ ...site, 'metronome.html': pair('home') }, true),
    ['metronome.html: carries the boxes home-ad_tool-wide, home-ad_section-wide, not tool-metronome-ad_tool-wide, tool-metronome-ad_section-wide'])
  assert.deepEqual(output({ ...site, 'index.html': pair('home', `${font}<script>document.documentElement.classList.toggle("house-ad-b",!0);</script>`) }, true),
    ['index.html: does not draw a box at random in its head'])
  assert.deepEqual(output({ 'assets/app.js': '' }, false), ['no HTML page in the build'])
  assert.deepEqual(output({ ...site, 'guide/mcp.html': font.replace(preload, '') + box }, true), ['guide/mcp.html: carries a house ad, but does not preload its font'])
  assert.deepEqual(output({ ...site, 'extension/index.html': preload }, true), ["extension/index.html: preloads the house ad's font, but carries no box"])
  // A page without the box's stylesheet, one whose font would come from another host, and no licence.
  assert.deepEqual(output({ ...site, 'guide/cli.html': `${preload}${box}` }, true), ['guide/cli.html: carries a house ad, but not its stylesheet'])
  assert.deepEqual(output({ 'guide/cli.html': site['guide/cli.html']!, 'assets/style.css': 'url(https://other.invalid/assets/archivo-ad.abc.woff2)' }, true),
    ['guide/cli.html: carries a house ad, but not its stylesheet', "the licence of the house ad's font is not in the build"])
  assert.deepEqual(output({ 'index.html': '', 'assets/style.css': '.house-ad-slot{}', 'assets/app.js': 'x="house-ad-slot"', 'assets/theme.js': 'toggle("house-ad-b",x)', 'assets/archivo-ad.abc.woff2': '' }, false),
    [`assets/style.css: ${off}`, `assets/app.js: ${off}`, `assets/theme.js: ${off}`, `assets/archivo-ad.abc.woff2: ${off}`])
  assert.deepEqual(output({ ...site, 'guide/cli.html': '<main>guide</main>' }, true), ['switched on, yet no docs page carries a house ad'])
})

test('a middle click counts as a click, a right click does not, and the box wires the rule', () => {
  assert.equal(houseAdAuxClickCounts(1), true)
  assert.equal(houseAdAuxClickCounts(2), false)
  const box = read('../.vitepress/components/HouseAd.vue')
  assert.match(box, /@click="params && track\('house_ad_click', params\)"/)
  assert.match(box, /@auxclick="\(event: MouseEvent\) => houseAdAuxClickCounts\(event\.button\) && params && track\('house_ad_click', params\)"/)
})
