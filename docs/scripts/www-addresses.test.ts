// Run with `npm test`. The website's old addresses and the docs' own. verify-www-addresses.ts checks the
// list against the real build; these pin the checker, and what the list must hold.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { SITE_URL, TOOLS_URL } from '../.vitepress/tools/site-url.ts'
import { filesOf } from './built-site.ts'
import { addressProblems, type WwwAddresses } from './www-addresses.ts'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const ADDRESSES = JSON.parse(readFileSync(new URL('../www-addresses.json', import.meta.url), 'utf8')) as WwwAddresses

const SITE = { paths: ['index.html', 'api/index.html', 'guide/node.html', 'humans.txt'], read: () => '' }
const problems = (redirects: Record<string, string>, stays: string[] = []) => addressProblems({ docs: SITE_URL, stays, redirects }, SITE)

test('filesOf: clean paths, files, folders and the root', () => {
  assert.deepEqual(filesOf('/guide/node'), ['guide/node', 'guide/node.html'])
  assert.deepEqual(filesOf('/api/'), ['api/index.html'])
  assert.deepEqual(filesOf('/'), ['index.html'])
})

test('addressProblems: a page, a folder and a file of the build pass, and nothing else does', () => {
  assert.deepEqual(problems({ '/modules.html': '/api/', '/guide/node': '/guide/node', '/docs/': '/', '/humans.txt': '/humans.txt' }, ['/metronome']), [])
  assert.deepEqual(problems({ '/old': '/guide/gone' }), ['/old: target /guide/gone is not in the build'])
  // GitHub Pages answers a folder's name without its slash with a second redirect.
  assert.deepEqual(problems({ '/old': '/api' }), ['/old: target /api is not in the build'])
  assert.deepEqual(problems({ '/metronome': '/' }, ['/metronome']), ['/metronome: both stays and moves'])
  // Both end up in a server's configuration.
  assert.deepEqual(problems({ '/a;b': '/', '/old': 'https://example.invalid/' }),
    ['/a;b: must be a plain absolute path', '/old: target https://example.invalid/ must be a plain absolute path'])
})

test('the docs\' pages move under the address they had, the musician pages stay', () => {
  assert.equal(ADDRESSES.docs, SITE_URL)
  for (const path of ['/guide/node', '/api/', '/examples/react', '/examples/01-vanilla-basic/', '/privacy', '/contributing', '/security', '/code-of-conduct']) {
    assert.equal(ADDRESSES.redirects[path], path)
  }
  for (const path of ['/', '/tap-tempo', '/metronome', '/extension/', '/website-privacy', '/robots.txt', '/ads.txt']) {
    assert.ok(ADDRESSES.stays.includes(path), path)
  }
})

// An address once published stays in the list: nothing in the repo knows it any more once its page is gone,
// so only the count shows that one was dropped. Update it when a page is added.
test('no address is dropped, and only the old copies of the front page go to the front page', () => {
  assert.equal(Object.keys(ADDRESSES.redirects).length, 485)
  const home = Object.entries(ADDRESSES.redirects).filter(([, to]) => to === '/').map(([from]) => from)
  assert.deepEqual(home.filter((from) => !/^\/(dist|docs|public)(\/|\/index|\/index\.html)?$/.test(from)), [])
})

// v5's API pages for the types v6 removed were live until the v6 release. Each one lands on the
// migration guide, which says what replaced it.
test('the v5 type pages v6 removed go to the v6 migration guide', () => {
  for (const name of ['BpmProgress', 'CreateRealtimeBpmAnalyzerOptions', 'Detector', 'TempogramMode', 'BiquadFilterOptions', 'AnalyzeFullBufferOptions']) {
    assert.equal(ADDRESSES.redirects[`/api/type-aliases/${name}.html`], '/guide/migration-v6', name)
  }
})

// The readmes, the packages' metadata and public/ can't read site-url.ts, so they hold the address itself.
test('every file that names one of the two sites names it as site-url.ts does, a docs page on the docs\' host', () => {
  // git grep exits 1, and so throws, if it finds nothing at all.
  const found = execFileSync('git', ['grep', '-IohE', 'https?://([a-z-]+\\.)?realtime-bpm-analyzer\\.com[^][ )"\'`<>]*', '--', '.', ':!docs/scripts', ':!*changelog.md'], { cwd: ROOT, encoding: 'utf8' })
  const urls = [...new Set(found.trim().split('\n'))]
  assert.ok(urls.length > 20, `${urls.length} addresses found`)
  for (const address of urls) {
    const { origin, pathname } = new URL(address)
    assert.ok(origin === SITE_URL || origin === TOOLS_URL, address)
    if (origin === TOOLS_URL) assert.ok(ADDRESSES.stays.includes(pathname), `${address} moved to ${SITE_URL}`)
  }
})
