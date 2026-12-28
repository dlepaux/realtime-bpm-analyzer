// Run with `npm test`. The house ad: nothing renders until the config is complete and on, the link
// carries exactly the four UTM tags built from the closed sets, the events carry those names and
// never an address, and every box holds a fixed size so it never moves the page. The boxes themselves are
// the build's to fetch (house-ad-files.test.ts). That a page counts and links the box it shows is
// analytics-contract.e2e.ts's, in a real browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EVENTS, PARAMS } from '../.vitepress/tools/analytics-events.ts'
import { gateEvent } from '../.vitepress/tools/analytics-gate.ts'
import {
  HOUSE_AD_CREATIVES,
  HOUSE_AD_PAGE_GROUPS,
  HOUSE_AD_PLACEMENTS,
  houseAdAuxClickCounts,
  houseAdContent,
  houseAdFontPreload,
  houseAdFor,
  houseAdHref,
  houseAdMarkup,
  houseAdOn,
  pageGroupOf,
  type HouseAdConfig,
} from '../.vitepress/tools/house-ad.ts'
import { HOUSE_AD_BOXES, HOUSE_AD_CONFIG } from '../.vitepress/tools/house-ad-config.ts'
import { houseAdProblems } from './house-ad-output.ts'

// A fake destination, so these hold whether the committed switch is on or off.
const ON: HouseAdConfig = { enabled: true, destination: 'https://example.invalid/', campaign: 'fake_campaign' }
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

test('the guides, the API and the examples map to their group, every other page to none', () => {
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
    ['/index', null],
    ['/privacy', null],
    ['/guide/', null],
    ['/guidelines', null],
  ]
  for (const [path, group] of cases) assert.equal(pageGroupOf(path), group, path)
})

test('both events are in the catalogue with the three names, and no address', () => {
  assert.deepEqual(EVENTS.house_ad_view, ['placement', 'page_group', 'creative'])
  assert.deepEqual(EVENTS.house_ad_click, ['placement', 'page_group', 'creative'])
  assert.deepEqual(PARAMS.page_group, HOUSE_AD_PAGE_GROUPS)
  assert.deepEqual(PARAMS.creative, HOUSE_AD_CREATIVES)
  for (const placement of HOUSE_AD_PLACEMENTS) assert.ok((PARAMS.placement as readonly string[]).includes(placement), placement)
})

test('the gate passes a box\'s params and refuses an address in any of them', () => {
  const params = { placement: 'ad_aside', page_group: 'guide', creative: '200x200' }
  assert.deepEqual(gateEvent('house_ad_view', params), { params, problems: [] })
  const sneaked = gateEvent('house_ad_click', { ...params, page_group: '/guide/getting-started', page_location: 'https://example.invalid/' })
  assert.equal(sneaked.params.page_group, 'invalid')
  assert.ok(!('page_location' in sneaked.params))
  assert.ok(sneaked.problems.length >= 2)
})

test('every docs box holds a fixed size, its name, in CSS: reserved before anything loads (CLS 0)', () => {
  const css = read('../.vitepress/components/HouseAd.vue')
  for (const creative of HOUSE_AD_CREATIVES) {
    const [width, height] = creative.split('x')
    const rule = new RegExp(`\\.maker-box\\.is-${creative} \\{[^}]*width: ${width}px;[^}]*height: ${height}px;`)
    assert.match(css, rule, creative)
  }
  // In a column narrower than the box, at 320px, it reaches into both margins and not past the screen.
  assert.match(css, /\.maker-box\.is-inline \{[^}]*margin: 32px min\(0px, calc\(\(100% - 300px\) \/ 2\)\);/)
  // In the prerendered HTML, never mounted after hydration: no ClientOnly, no onMounted gate.
  assert.doesNotMatch(css, /ClientOnly|onMounted/)
})

test('a box keeps its fetched markup and gets only our link, marked as an ad\'s, and each place shows its own box', () => {
  assert.equal(houseAdMarkup('<div><a class="x" href="https://old.invalid/" title="y">z</a></div>', 'https://new.invalid/?a=$&&b=2'),
    '<div><a class="x" href="https://new.invalid/?a=$&amp;&amp;b=2" rel="sponsored" title="y">z</a></div>')
  const component = read('../.vitepress/components/HouseAd.vue')
  assert.match(component, /v-html="houseAdMarkup\(BOX\[placement\]\.markup, ad\.href\)"/)
  for (const [place, name, file] of [['ad_aside', 'box200x200', '200x200'], ['ad_inline', 'box300x250', '300x250']]) {
    assert.match(component, new RegExp(`${place}: \\{[^}]*markup: ${name} \\}`), place)
    assert.ok(component.includes(`import ${name} from '../assets/house-ad/${file}.html?raw'`), place)
  }
})

test('a page with a box preloads its font, from this site; no other page does, nor any page while off', () => {
  const assets = ['/assets/inter-roman-latin.x.woff2', '/assets/maker-font.abc.woff2']
  assert.deepEqual(houseAdFontPreload(ON, '/guide/cli', assets),
    [['link', { rel: 'preload', href: '/assets/maker-font.abc.woff2', as: 'font', type: 'font/woff2', crossorigin: '' }]])
  assert.deepEqual(houseAdFontPreload(ON, '/index', assets), [])
  assert.deepEqual(houseAdFontPreload({ ...ON, enabled: false }, '/guide/cli', assets), [])
})

test('switched off, the build fetches nothing and reads an empty component in place of the boxes', () => {
  // The step itself, on and off, is house-ad-files.test.ts's.
  assert.match(read('../.vitepress/config.ts'), /plugins: \[.*\.\.\.houseAdFiles\(houseAdOn\(HOUSE_AD_CONFIG\), HOUSE_AD_FOLDER, takeHouseAd\)/)
  assert.match(read('../.vitepress/config.ts'), /houseAdOn\(HOUSE_AD_CONFIG\)\s+\? \[\]\s+: \[\{\s+find: [^\n]*HouseAd\\\.vue[^\n]*\s+replacement: [^\n]*house-ad-off\.ts/)
})

test('switched off, the layout passes the theme no house ad slot at all', () => {
  const layout = read('../.vitepress/theme/Layout.vue')
  assert.match(layout, /v-if="houseAdHere"\s+#aside-top/)
  assert.match(layout, /v-if="houseAdHere"\s+#doc-footer-before/)
  assert.match(layout, /const houseAd = houseAdOn\(HOUSE_AD_CONFIG\)/)
  assert.match(layout, /houseAd && pageGroupOf\(route\.path\) !== null/)
})

test('the built pages: off, none carries a box; on, the docs pages do and the front page does not', () => {
  const box = '<aside class="maker-box is-200x200 is-aside"><a href="https://example.invalid/?utm_medium=house_ad">x</a></aside>'
  const preload = '<link rel="preload" href="/assets/maker-font.abc.woff2" as="font">'
  const font = `<link rel="preload stylesheet" href="/assets/style.css" as="style">${preload}`
  const site: Record<string, string> = {
    'index.html': '<main>front page</main>',
    'guide/cli.html': `${font}<main>${box}</main>`,
    'assets/app.js': 'class:"maker-box"',
    'assets/style.css': '@font-face{src:url(/assets/maker-font.abc.woff2)}',
    'assets/maker-font.OFL.txt': 'licence',
  }
  const output = (pages: Record<string, string>, on: boolean) =>
    houseAdProblems({ on, paths: Object.keys(pages), read: (path) => pages[path] ?? '' })
  const off = 'carries a house ad while it is switched off'
  // The event names, with an underscore, stay in the catalogue whatever the switch says.
  assert.deepEqual(output({ 'index.html': '<main>front page</main>', 'guide/cli.html': '<main>guide</main>', 'assets/app.js': '"house_ad_view"' }, false), [])
  assert.deepEqual(output(site, true), [])
  assert.deepEqual(output(site, false), [`guide/cli.html: ${off}`, `assets/app.js: ${off}`])
  assert.deepEqual(output({ ...site, 'index.html': font + box }, true), ['index.html: carries a house ad, but is not a page that shows one'])
  assert.deepEqual(output({ 'assets/app.js': '' }, false), ['no HTML page in the build'])
  assert.deepEqual(output({ ...site, 'guide/mcp.html': font.replace(preload, '') + box }, true), ['guide/mcp.html: carries a house ad, but does not preload its font'])
  assert.deepEqual(output({ ...site, 'privacy.html': preload }, true), ["privacy.html: preloads the house ad's font, but carries no box"])
  // A page without the box's stylesheet, one whose font would come from another host, and no licence.
  assert.deepEqual(output({ ...site, 'guide/cli.html': `${preload}${box}` }, true), ['guide/cli.html: carries a house ad, but not its stylesheet'])
  assert.deepEqual(output({ 'guide/cli.html': site['guide/cli.html']!, 'assets/style.css': 'url(https://other.invalid/assets/maker-font.abc.woff2)' }, true),
    ['guide/cli.html: carries a house ad, but not its stylesheet', "the licence of the house ad's font is not in the build"])
  assert.deepEqual(output({ 'index.html': '', 'assets/style.css': '.maker-box.is-200x200{}', 'assets/maker-font.abc.woff2': '' }, false),
    [`assets/style.css: ${off}`, `assets/maker-font.abc.woff2: ${off}`])
  // One page that lost its box, beside one that has it. A runnable example is no page of the docs' theme.
  assert.deepEqual(output({ ...site, 'guide/mcp.html': '<main>guide</main>', 'examples/01-vanilla-basic/index.html': '<main>demo</main>' }, true),
    ['guide/mcp.html: switched on, yet it carries no house ad'])
})

test('the built box: no class, id or served file is named after an ad, but for its pinned markup\'s own class', () => {
  const box = (attributes: string, tag = 'aside') =>
    `<${tag} ${attributes}><a class="tsl-ad" href="https://example.invalid/?utm_medium=house_ad">x</a></${tag}>`
  // As on a docs page, two boxes: the one under test comes second, and the page's own names are not the box's.
  const page = (second: string) => '<link rel="preload stylesheet" href="/assets/style.css"><link rel="preload" href="/assets/maker-font.abc.woff2">'
    + `<aside class="sidebar"><i id="an-ad">x</i></aside>${box('class="maker-box"')}${second}`
  const output = (attributes: string, files: readonly string[] = [], tag = 'aside') => {
    const site: Record<string, string> = {
      'guide/cli.html': page(box(attributes, tag)),
      'assets/style.css': '@font-face{src:url(/assets/maker-font.abc.woff2)}',
      'assets/maker-font.OFL.txt': 'licence',
      ...Object.fromEntries(files.map((file) => [file, ''])),
    }
    return houseAdProblems({ on: true, paths: Object.keys(site), read: (path) => site[path] ?? '' })
  }
  assert.deepEqual(output('class="maker-box is-200x200 is-aside"'), [])
  for (const name of ['house-ad', 'is-ad_aside', 'is-ad_inline', 'houseAd', 'ads']) {
    assert.deepEqual(output(`class="maker-box ${name}"`), [`guide/cli.html: names its box after an ad: ${name}`])
    assert.deepEqual(output(`id="${name}" class="maker-box"`), [`guide/cli.html: names its box after an ad: ${name}`])
  }
  assert.deepEqual(output('\nclass="house-ad"'), ['guide/cli.html: names its box after an ad: house-ad'])
  for (const file of ['assets/archivo-ad.B1c2D3e4.woff2', 'assets/archivo-ad.OFL.txt', 'assets/chunks/HouseAd.B1c2D3e4.js']) {
    assert.deepEqual(output('class="maker-box"', [file]), [`${file}: a served file named after an ad`])
  }
  // A hash can spell anything, a longer word is no ad, and a page or an example has a name of its own.
  assert.deepEqual(output('class="maker-box shadow"', [
    'assets/app.x-ad_-Ad.js', 'assets/loadAudio.B1c2D3e4.js', 'assets/guide_ad-hoc.md.B1c2D3e4.lean.js', 'examples/01-vanilla-basic/assets/index-b92f0jAd.js',
  ]), [])
  // A box the check can't read is a problem, not a pass.
  assert.deepEqual(output('class="maker-box"', [], 'div'), ['guide/cli.html: carries a house ad, but not in an <aside> whose names can be read'])
})

test('a middle click counts as a click, a right click does not, and the box wires the rule', () => {
  assert.equal(houseAdAuxClickCounts(1), true)
  assert.equal(houseAdAuxClickCounts(2), false)
  const box = read('../.vitepress/components/HouseAd.vue')
  assert.match(box, /@click="params && track\('house_ad_click', params\)"/)
  assert.match(box, /@auxclick="\(event: MouseEvent\) => houseAdAuxClickCounts\(event\.button\) && params && track\('house_ad_click', params\)"/)
})
