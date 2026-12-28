// Run with `npm test`. Which pages without a frontmatter description get one of their own.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fallbackDescription, SITE_DESCRIPTION } from '../.vitepress/tools/page-description.ts'

test('fallbackDescription: each copied root file gets its own, and the file exists', () => {
  const pages = ['privacy.md', 'security.md', 'contributing.md', 'code-of-conduct.md']
  const descriptions = pages.map((page) => fallbackDescription(page, ''))
  for (const [index, page] of pages.entries()) {
    assert.ok(descriptions[index], `${page} has no description`)
    // copy:markdown copies them from the repository root: a renamed file would lose its line silently.
    assert.ok(existsSync(new URL(`../../${page}`, import.meta.url)), `../${page} is not at the root`)
  }
  assert.equal(new Set(descriptions).size, pages.length)
})

test('fallbackDescription: API pages are described by their own title', () => {
  assert.match(fallbackDescription('api/index.md', 'realtime-bpm-analyzer') ?? '', /^API reference of realtime-bpm-analyzer/)
  assert.equal(
    fallbackDescription('api/functions/analyzeFullBuffer.md', 'Function: analyzeFullBuffer()'),
    'Function: analyzeFullBuffer(), in the API reference of realtime-bpm-analyzer, generated from its TypeScript source.',
  )
  assert.equal(fallbackDescription('api/functions/x.md', '  '), undefined)
})

test('fallbackDescription: every other page keeps the frontmatter route', () => {
  for (const page of ['index.md', 'guide/node.md', 'examples/react.md']) {
    assert.equal(fallbackDescription(page, 'Title'), undefined)
  }
})

// verify:seo flags a page carrying SITE_DESCRIPTION, so it must be what VitePress falls back to.
test('SITE_DESCRIPTION is the description config.ts gives the site', () => {
  const config = readFileSync(new URL('../.vitepress/config.ts', import.meta.url), 'utf8')
  assert.match(config, /\n {2}description: SITE_DESCRIPTION,/)
  assert.ok(SITE_DESCRIPTION.length > 0)
})
