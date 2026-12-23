// Run with `npm test`. The promises "collects nothing" and "no tracking" belong to the
// library, the CLI and the MCP server, never to the website, which measures its own pages.
// See "Privacy wording" in contributing.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { HOME_FAQ } from '../.vitepress/tools/site-schema.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

// What only the website says about itself: its tool pages, what search and AI engines read,
// and the hero's copy. Guides and the extension's pages are left out because they speak for
// the library and the extension, where these words are true.
const WEBSITE_SURFACES = [
  '../index.md',
  '../tap-tempo.md',
  '../metronome.md',
  '../bpm-to-ms.md',
  '../bpm-to-frames.md',
  '../video-bpm.md',
  '../strobe-light.md',
  '../.vitepress/components/StrobeLight.vue',
  '../website-privacy.md',
  '../public/llms.txt',
  '../.vitepress/tools/site-schema.ts',
  '../.vitepress/tools/extension-promo.ts',
  '../.vitepress/tools/analytics-events.ts',
  '../.vitepress/components/BpmHeroTool.vue',
  ...readdirSync(new URL('../examples/', import.meta.url))
    .filter((name) => name.endsWith('.md'))
    .map((name) => `../examples/${name}`),
]

const FALSE_OF_THE_WEBSITE = [
  /\bno (tracking|analytics|cookies|telemetry|data collection)\b(?! parameters)/i,
  /\bcollects? (nothing|no data)\b/i,
  /\b(does not|doesn't) (track|collect)\b/i,
  /\b(works?|runs?|available|usable) offline\b/i,
]

// Wrong even beside another subject: the reader takes the whole product for private.
const ALWAYS_FALSE = [/\bprivate (BPM|tool|analy[sz]er|analysis)\b/i, /\b100% priva/i]

// A line that names another subject may say these words truthfully.
const NAMES_ANOTHER_SUBJECT = /\b(library|CLI|MCP server|extension)\b/i

test('website surfaces: no line promises the website collects nothing', () => {
  for (const path of WEBSITE_SURFACES) {
    for (const [index, line] of read(path).split('\n').entries()) {
      const claims = NAMES_ANOTHER_SUBJECT.test(line) ? ALWAYS_FALSE : [...ALWAYS_FALSE, ...FALSE_OF_THE_WEBSITE]
      for (const claim of claims) {
        assert.ok(!claim.test(line), `${path}:${index + 1} matches ${claim}: ${line.trim()}`)
      }
    }
  }
})

// When the loader goes or changes (a consent step would change it), this fails so the policy moves with it.
test('website privacy: names the analytics the site really loads', () => {
  assert.match(read('../.vitepress/config.ts'), /gaLoaderScript\(\)/)
  assert.match(read('../.vitepress/tools/analytics-loader.ts'), /googletagmanager\.com\/gtag\/js/)
  const policy = read('../website-privacy.md')
  assert.match(policy, /Google Analytics 4/)
  assert.match(policy, /gtag\.js/)
  assert.doesNotMatch(policy, /Tag Manager/)
})

// The event list is printed from the catalogue track() is typed from, so it can't drift.
test('website privacy: the event list comes from the analytics catalogue', () => {
  assert.match(read('../website-privacy.md'), /<AnalyticsEventList \/>/)
  assert.match(read('../.vitepress/components/AnalyticsEventList.vue'), /from '\.\.\/tools\/analytics-events'/)
})

test('website privacy: stream events are described as they are sent, with no address', () => {
  assert.doesNotMatch(read('../website-privacy.md'), /address of a stream/i)
})

// The metronome writes its settings into the page's address, and a link from a kept track carries the
// track's tempo there. Google's tag attaches that address to every event, so neither stays on the device.
test('website privacy: what goes in the address is not said to be never sent', () => {
  const policy = read('../website-privacy.md')
  assert.doesNotMatch(policy, /metronome's\s+settings(?:(?!\n\n)[\s\S])*never\s+sent/)
  assert.match(policy.replace(/\s+/g, ' '), /When you open the metronome from a track, that track's tempo goes in the page's address/)
})

test('home FAQ: the audio answer also says the website measures its pages', () => {
  const answer = HOME_FAQ.find(({ q }) => q === 'Is my audio sent to a server?')
  assert.ok(answer)
  assert.match(answer.a, /Your audio never leaves your device/)
  assert.match(answer.a, /Google Analytics/)
})

// The tool's answers said GA measured "its own pages" while it records the tempo and the
// file's size, type and duration. Each answer names what is recorded, and the page
// links the policy, since a frontmatter answer renders as plain text.
test('tool FAQs: the privacy answer says what Google Analytics records, and the page links the policy', () => {
  const video = read('../video-bpm.md')
  const videoAnswer = video.split('\n').find((line) => line.includes('Google Analytics'))
  const homeAnswer = HOME_FAQ.find(({ q }) => q === 'Is my audio sent to a server?')?.a
  for (const answer of [homeAnswer, videoAnswer]) {
    assert.ok(answer)
    // "such as": the list is examples, not everything the site sends (website-privacy.md is).
    assert.match(answer, /, such as the tempo found/)
    assert.match(answer, /size, type and duration/)
    assert.match(answer, /never records the (file|video), its sound or its name/)
  }
  for (const path of ['../index.md', '../video-bpm.md']) {
    assert.match(read(path), /\]\(\/website-privacy\)/, path)
  }
})

// From 1.0.1 the settings page keeps its choice in storage.local until the extension is removed, and from the
// release of the extension's own page the readings history and the rating counter are kept there too, so both
// pages must name all three, and neither may say the extension stores only session data.
test('extension pages: what the extension keeps is named, and nothing claims session-only storage', () => {
  const flat = (path: string) => read(path).replace(/\s+/g, ' ')
  const privacy = flat('../extension/privacy.md')
  assert.ok(privacy.includes('**Your readings history**, which is on unless you turn it off'), 'extension/privacy.md must describe the readings history')
  assert.ok(privacy.includes('It never holds the page\'s address'), 'extension/privacy.md must say the history holds no address')
  assert.ok(privacy.includes('**Your choices on the settings page**'), 'extension/privacy.md must list the settings kept in local storage')
  assert.ok(privacy.includes('**A count of the tempos it has shown you**'), 'extension/privacy.md must describe the rating counter')
  assert.match(flat('../extension/welcome.md'), /It keeps three things longer, in the browser's local storage on your device: your choices on its settings page, a count of the readings it has shown .* the history of your readings, .* never the page's address\. .* None of it is ever sent\./)
  for (const path of ['../extension/privacy.md', '../extension/welcome.md']) {
    assert.doesNotMatch(flat(path), /\bstores only\b/i, path)
    assert.doesNotMatch(flat(path), /one thing it keeps/i, path)
  }
})

// These are published on the website too, where a reader takes "no tracking" for the site's own.
test('library documents: each one points at the website privacy page', () => {
  for (const path of ['../../readme.md', '../../privacy.md', '../../security.md']) {
    assert.match(read(path), /realtime-bpm-analyzer\.com\/website-privacy/, path)
  }
})
