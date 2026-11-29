// Run with `npm test`. The musician pages, which load as a full document so a separate build
// can serve them: the list, the router's decision for each kind of link, and the docs' sitemap.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MUSICIAN_PAGES, docsSitemap, isMusicianPage, needsFullLoad } from '../.vitepress/tools/musician-pages.ts'

const SITE = 'https://www.realtime-bpm-analyzer.com'
const GUIDE = `${SITE}/guide/getting-started`

test('the list holds the home, the tools, the extension pages and the website privacy notice', () => {
  assert.deepEqual([...MUSICIAN_PAGES].sort(), [
    '/',
    '/bpm-to-frames',
    '/bpm-to-ms',
    '/extension/',
    '/extension/goodbye',
    '/extension/privacy',
    '/extension/welcome',
    '/extension/whats-new',
    '/metronome',
    '/strobe-light',
    '/tap-tempo',
    '/tools',
    '/video-bpm',
    '/website-privacy',
  ])
})

test('isMusicianPage matches each page in its clean and its .html form', () => {
  for (const path of ['/', '/index.html', '/tools', '/tools.html', '/metronome', '/metronome.html',
    '/extension/', '/extension/index.html', '/extension/welcome', '/extension/welcome.html', '/website-privacy.html']) {
    assert.equal(isMusicianPage(path), true, path)
  }
})

test('isMusicianPage leaves out the docs, the library pages and near misses', () => {
  for (const path of ['/guide/getting-started', '/api/', '/examples/basic-usage', '/privacy', '/security',
    '/readme', '/extension', '/metronome/', '/metronome/index.html', '/metronomes', '/tools/foo', '']) {
    assert.equal(isMusicianPage(path), false, path)
  }
})

test('needsFullLoad: a docs page linking to a musician page loads it as a full document', () => {
  for (const to of ['/metronome', '/tools', '/', '/extension/welcome?v=1.2.0&from=update', '/#faq', '/tap-tempo.html']) {
    assert.equal(needsFullLoad(to, GUIDE), true, to)
  }
  assert.equal(needsFullLoad(`${SITE}/metronome`, GUIDE), true, 'absolute same-origin URL')
})

test('needsFullLoad: every spelling VitePress would resolve to a musician page loads it as a document', () => {
  // VitePress lowercases a path and treats foo, foo/ and foo/index alike, so these would render its copy.
  for (const to of ['/extension', '/metronome/', '/Metronome', '/metronome/index', '/index', '/EXTENSION/Welcome']) {
    assert.equal(needsFullLoad(to, GUIDE), true, to)
  }
})

test('needsFullLoad: a link to another docs page stays a client-side route', () => {
  for (const to of ['/guide/how-it-works', '/api/', '/examples/react', '/privacy', '/metronome/extra']) {
    assert.equal(needsFullLoad(to, `${SITE}/metronome`), false, to)
  }
})

test('needsFullLoad: a hash link on the same page stays client-side', () => {
  assert.equal(needsFullLoad('#how-it-works', `${SITE}/`), false)
  assert.equal(needsFullLoad('/#how-it-works', `${SITE}/`), false)
  assert.equal(needsFullLoad('/metronome#faq', `${SITE}/metronome`), false)
})

test('needsFullLoad: the first load of a musician page this build serves never reloads it', () => {
  // The router runs the hook with the current address on boot, already normalized to the clean form.
  assert.equal(needsFullLoad('/metronome', `${SITE}/metronome`), false)
  assert.equal(needsFullLoad('/metronome', `${SITE}/metronome.html`), false)
  assert.equal(needsFullLoad('/', `${SITE}/index.html`), false)
  assert.equal(needsFullLoad('/extension/', `${SITE}/extension/index.html`), false)
  assert.equal(needsFullLoad('/metronome?bpm=120', `${SITE}/metronome`), false)
  // GitHub Pages also serves /index and /extension/index, which the router normalizes to / and /extension/.
  assert.equal(needsFullLoad('/', `${SITE}/index`), false)
  assert.equal(needsFullLoad('/extension/', `${SITE}/extension/index`), false)
})

test('needsFullLoad: another origin is never the router\'s, so it is left alone', () => {
  assert.equal(needsFullLoad('https://example.com/metronome', GUIDE), false)
  assert.equal(needsFullLoad('http://www.realtime-bpm-analyzer.com/metronome', GUIDE), false)
})

const sitemapOf = (paths: readonly string[]) =>
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  + paths.map((path) => `<url><loc>${SITE}${path}</loc><lastmod>2026-11-29T00:00:00.000Z</lastmod></url>`).join('')
  + '</urlset>'

test('docsSitemap drops the musician pages and keeps every other entry as written', () => {
  const docs = ['/api/', '/guide/getting-started', '/privacy', '/examples/vue']
  const all = ['/', '/api/', '/metronome', '/guide/getting-started', '/extension/', '/extension/privacy',
    '/privacy', '/website-privacy', '/examples/vue']
  assert.equal(docsSitemap(sitemapOf(all)), sitemapOf(docs))
})

test('docsSitemap refuses an entry it cannot read rather than guess', () => {
  assert.throws(() => docsSitemap('<urlset><url><lastmod>x</lastmod></url></urlset>'), /without a <loc>/)
})
