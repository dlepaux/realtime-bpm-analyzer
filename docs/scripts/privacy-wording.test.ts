// Run with `npm test`. The promises "collects nothing" and "no tracking" belong to the
// library, the CLI and the MCP server, never to the website, which measures its own pages.
// See "Privacy wording" in contributing.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { TOOLS_URL } from '../.vitepress/tools/site-url.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

// What only the website says about itself: its front page, the examples, and what search and AI
// engines read. The guides are left out because they speak for the library, where these words are true.
const WEBSITE_SURFACES = [
  '../index.md',
  '../public/llms.txt',
  '../.vitepress/tools/site-schema.ts',
  '../.vitepress/tools/page-description.ts',
  '../.vitepress/tools/analytics-events.ts',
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

// When the loader goes or changes (a consent step would change it), this fails so the policy, which the
// tools' website holds for both, moves with it.
test('website privacy: the site loads the analytics the policy names, Google Analytics through gtag.js', () => {
  assert.match(read('../.vitepress/config.ts'), /gaLoaderScript\(\)/)
  assert.match(read('../.vitepress/tools/analytics-loader.ts'), /googletagmanager\.com\/gtag\/js/)
})

// These are published on the website too, where a reader takes "no tracking" for the site's own.
test('library documents: each one points at the website privacy page', () => {
  for (const path of ['../../readme.md', '../../privacy.md', '../../security.md', '../examples/microphone-input.md', '../public/llms.txt']) {
    assert.ok(read(path).includes(`${TOOLS_URL}/website-privacy)`), path)
  }
})
