// Run with `npm test`. Which page carries which schema, and what the guides may claim.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { isGuidePage, isNoindexPage, isUnpublishedGuide, readableDate, siteGraph, techArticle, UNPUBLISHED_GUIDES } from '../.vitepress/tools/site-schema.ts'

const types = (path: string) => siteGraph(path).map((node) => (node as { '@type': string })['@type'])

test('siteGraph: the front page names the site and the library', () => {
  assert.deepEqual(types('index.md'), ['WebSite', 'SoftwareSourceCode'])
})

test('siteGraph: the library only describes the pages about it', () => {
  for (const path of ['guide/getting-started.md', 'examples/react.md', 'api/index.md']) {
    assert.deepEqual(types(path), ['SoftwareSourceCode'], path)
  }
  for (const path of ['contributing.md', 'privacy.md', 'readme.md']) {
    assert.deepEqual(types(path), [], path)
  }
})

test('isNoindexPage: the docs readme leaves the sitemap', () => {
  for (const url of ['readme', '/readme.html']) assert.ok(isNoindexPage(url), url)
  for (const url of ['', 'guide/readme-tips', 'guide/node', 'guide/client', 'guide/cli', '/guide/mcp.html', 'guide/java', '/guide/python.html', 'guide/csharp', '/guide/swift.html', 'privacy']) {
    assert.ok(!isNoindexPage(url), url)
  }
})

// The noindex flips, each lifted once its package was published, made the CLI, MCP, Java, Python, C# and Swift guides articles.
test('isUnpublishedGuide and isGuidePage: the CLI, MCP, Java, Python, C# and Swift guides are articles', () => {
  assert.deepEqual(UNPUBLISHED_GUIDES, [])
  for (const path of ['guide/cli.md', '/guide/mcp', 'guide/java.md', '/guide/python', 'guide/csharp.md', '/guide/swift', 'guide/node.md']) assert.ok(!isUnpublishedGuide(path), path)
  for (const path of ['guide/node.md', 'guide/beat-detection-web-audio.md', 'guide/cli.md', 'guide/mcp.md', 'guide/java.md', 'guide/python.md', 'guide/csharp.md', 'guide/swift.md']) {
    assert.ok(isGuidePage(path), path)
  }
  for (const path of ['index.md', 'examples/react.md']) {
    assert.ok(!isGuidePage(path), path)
  }
})

test('techArticle: names the author and publisher, and dates only what git knows', () => {
  const facts = { headline: 'BPM Detection in Node.js', description: 'd', url: 'https://example.invalid/guide/node' }
  const dated = techArticle({ ...facts, modified: Date.UTC(2026, 10, 3), published: Date.UTC(2025, 0, 2) })
  assert.equal(dated['@type'], 'TechArticle')
  assert.equal(dated.author.name, 'David Lepaux')
  assert.equal(dated.publisher.name, 'David Lepaux')
  assert.equal(dated.dateModified, '2026-11-03T00:00:00.000Z')
  assert.equal(dated.datePublished, '2025-01-02T00:00:00.000Z')
  // An uncommitted file has no git date: VitePress reports 0 or NaN.
  for (const unknown of [undefined, 0, Number.NaN]) {
    const undated = techArticle({ ...facts, modified: unknown, published: unknown })
    assert.ok(!('dateModified' in undated) && !('datePublished' in undated), String(unknown))
  }
})

test('readableDate: the same words on the server and in any browser time zone', () => {
  assert.equal(readableDate(Date.UTC(2026, 10, 3, 23, 30)), 'November 3, 2026')
  assert.equal(readableDate(0), undefined)
  assert.equal(readableDate(Number.NaN), undefined)
})

test('no unmeasured tolerance or accuracy praise in the guides', () => {
  // "within 4% of the true tempo" defines what a right reading is for confidence, so it stays.
  // A ± tolerance or a grade of the accuracy would be a claim, and nothing has measured one.
  const claim = /±\s*\d+\s*%|excellent accuracy/i
  const dir = new URL('../guide/', import.meta.url)
  const guides = readdirSync(dir).filter((name) => name.endsWith('.md'))
  assert.ok(guides.length > 5, 'the guides moved')
  for (const name of guides) assert.ok(!claim.test(readFileSync(new URL(name, dir), 'utf8')), name)
})

test('no long dash on the front page', () => {
  // Plain copy rule: a long dash reads as generated text, in the snippet too.
  const source = readFileSync(new URL('../index.md', import.meta.url), 'utf8')
  for (const [index, line] of source.split('\n').entries()) assert.doesNotMatch(line, /[\u2013\u2014]/, `index.md:${index + 1}`)
})
