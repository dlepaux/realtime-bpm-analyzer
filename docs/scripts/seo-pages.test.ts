// Run with `npm test`. What the page sources must say for search engines and AI readers:
// the CLI, MCP, Java, Python, C# and Swift guides are in every list since their noindex flips, and the titles and snippets this repo has tuned stay within what results show.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SITE_URL } from '../.vitepress/tools/site-url.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

/** A `key: value` line of a page's frontmatter, unquoted. Enough for title and description. */
function field(source: string, key: string): string | undefined {
  const frontmatter = source.split(/^---$/m)[1] ?? ''
  const line = frontmatter.match(new RegExp(`^${key}: *(.+)$`, 'm'))?.[1]
  return line?.trim().replace(/^(["'])(.*)\1$/, '$2')
}

const SUFFIX = ' | Realtime BPM Analyzer'
// Pages whose title and description were measured against these limits. Add a page once
// its copy fits.
const MEASURED = {
  'index.md': { description: true },
  'guide/node.md': { title: true, description: true },
  'guide/beat-detection-web-audio.md': { description: true },
  'guide/realtime-bpm-detection.md': { description: true },
  // The SEO audit's list: the guides it rewrote or whose titles were cut off in results.
  'guide/introduction.md': { title: true, description: true },
  'guide/how-it-works.md': { title: true, description: true },
  'guide/core-concepts.md': { title: true, description: true },
  'guide/performance.md': { title: true, description: true },
  'guide/strict-csp.md': { title: true, description: true },
  'guide/browser-compatibility.md': { title: true, description: true },
} as const

test('titles fit in about 60 characters with the suffix, descriptions in 155', () => {
  for (const [path, limits] of Object.entries(MEASURED)) {
    const source = read(`../${path}`)
    const title = field(source, 'title')
    const description = field(source, 'description')
    assert.ok(title && description, `${path}: no title or description`)
    if ('title' in limits) assert.ok(`${title}${SUFFIX}`.length <= 60, `${path}: title ${`${title}${SUFFIX}`.length} characters`)
    if ('description' in limits) assert.ok(description.length <= 155, `${path}: description ${description.length} characters`)
  }
})

test('the guides whose openings answer first still do', () => {
  const opening = (path: string) => read(`../${path}`).split(/^# .+$/m)[1]?.trim().split('\n\n')[0] ?? ''
  assert.match(opening('guide/beat-detection-web-audio.md'), /^Beat detection is three tasks/)
  assert.match(opening('guide/realtime-bpm-detection.md'), /^To detect BPM in real time/)
  assert.match(opening('guide/bpm-from-microphone.md'), /^To detect BPM from the microphone/)
})

// The noindex flips, each lifted once its package was published: the CLI and MCP server are on npm, the Java port on Maven
// Central, the Python port on PyPI, and the C# and Swift ports publish from the release pipeline.
test('the CLI, MCP, Java, Python, C# and Swift guides are in the sidebar, llms.txt and the search', () => {
  const config = read('../.vitepress/config.ts')
  const llms = read('../public/llms.txt')
  for (const name of ['cli', 'mcp', 'java', 'python', 'csharp', 'swift']) {
    assert.ok(config.includes(`link: '/guide/${name}' }`), `config.ts: /guide/${name} is not in the sidebar`)
    assert.ok(llms.includes(`${SITE_URL}/guide/${name})`), `llms.txt: /guide/${name}`)
    assert.equal(field(read(`../guide/${name}.md`), 'search'), undefined, `guide/${name}.md: still out of the search`)
  }
})

test('llms.txt lists the tutorials and the v6 migration', () => {
  const llms = read('../public/llms.txt')
  for (const path of ['realtime-bpm-detection', 'bpm-from-microphone', 'react-bpm-hook', 'migration-v6']) {
    assert.ok(llms.includes(`${SITE_URL}/guide/${path})`), path)
  }
})

test('the microphone guide links where readers go next', () => {
  assert.ok(read('../guide/bpm-from-microphone.md').includes('(/guide/beat-detection-web-audio)'))
})
