// Run with `npm test`. What the docs say about Tessarel: on which pages, where on each, and under which names.
// That a page counts what it shows is analytics-contract.e2e.ts's, in a real browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createMarkdownRenderer } from 'vitepress'
import { groupOfPage, tessarelLink, tessarelNotes } from '../.vitepress/tools/tessarel.ts'

const md = await createMarkdownRenderer('.', { config: tessarelNotes })
/** The page's blocks in order, each by its text, the note by its tag. */
const blocks = (relativePath: string, page: string) => md.parse(page, { path: relativePath, relativePath, cleanUrls: true })
  .filter((token) => token.type === 'inline' || token.type === 'html_block')
  .map((token) => token.content.trim())

test('the guides, the API reference and the examples say it, and no other page', () => {
  const groups = { 'guide/node.md': 'guide', 'guide/cli.md': 'cli', 'guide/mcp.md': 'mcp', 'api/index.md': 'api', 'api/classes/A.md': 'api', 'examples/react.md': 'examples' }
  for (const [file, group] of Object.entries(groups)) assert.equal(groupOfPage(file), group, file)
  for (const file of ['index.md', 'privacy.md', 'contributing.md', 'guidelines.md']) {
    assert.equal(groupOfPage(file), null, file)
    assert.deepEqual(blocks(file, '# T\n\nOpening.'), ['T', 'Opening.'])
  }
})

test('a guide says it once, under its opening paragraph', () => {
  const note = '<TessarelNote group="guide" />'
  assert.deepEqual(blocks('guide/node.md', '# T\n\nOpening.\n\nMore.\n\n## S\n\nText.'), ['T', 'Opening.', note, 'More.', 'S', 'Text.'])
  // Never between a paragraph and the block it announces.
  assert.deepEqual(blocks('guide/node.md', '# T\n\nIt is here:\n\n- one\n- two\n\nMore.'), ['T', 'It is here:', 'one', 'two', note, 'More.'])
  assert.deepEqual(blocks('guide/node.md', '# T\n\n## S\n\nText.'), ['T', note, 'S', 'Text.'])
})

test('a reference page says it before its first section, or last when it has none', () => {
  const note = '<TessarelNote group="api" />'
  assert.deepEqual(blocks('api/functions/f.md', 'Crumbs\n\n# F\n\nDefined in: x\n\nWhat it does.\n\n## Parameters'), ['Crumbs', 'F', 'Defined in: x', 'What it does.', note, 'Parameters'])
  assert.deepEqual(blocks('api/type-aliases/T.md', '# T\n\nWhat it is.'), ['T', 'What it is.', note])
})

test('the link leads to the music apps page with the tags its reports read', () => {
  assert.equal(
    tessarelLink('cli'),
    'https://tessarel.io/music-apps?utm_source=realtime-bpm-analyzer.com&utm_medium=referral&utm_campaign=tessarel_waitlist&utm_content=cli-top-music_apps_a_blue',
  )
})

// Names in the code say what the thing is: a note in the page's own words.
test('its code names it as what it is, a note of the page', () => {
  for (const file of ['components/TessarelNote.vue', 'tools/tessarel.ts']) {
    const code = readFileSync(new URL(`../.vitepress/${file}`, import.meta.url), 'utf8')
    assert.doesNotMatch(code, /(?<![a-z])ads?(?![a-z])|sponsor|promo|banner/i, file)
  }
})
