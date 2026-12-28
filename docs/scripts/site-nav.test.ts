// Run with `npm test`. The top navigation: what each menu holds, and which pages light it up.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { DefaultTheme } from 'vitepress'
import { siteNav } from '../.vitepress/tools/site-nav.ts'
import { TOOLS_URL } from '../.vitepress/tools/site-url.ts'

const VERSION = '5.6.1'
const CHANGELOG = 'https://github.com/dlepaux/realtime-bpm-analyzer/blob/main/packages/realtime-bpm-analyzer/changelog.md'

type Entry = { text?: string; link?: string; items?: readonly Entry[]; activeMatch?: string; target?: string }

const entries = (nav: readonly DefaultTheme.NavItem[]) => nav as readonly Entry[]
const menu = (nav: readonly DefaultTheme.NavItem[], text: string): Entry => {
  const found = entries(nav).find((item) => item.text === text)
  assert.ok(found, `no ${text} menu`)
  return found
}
/** Every link in a menu tree, depth first, as [text, link]. */
const links = (items: readonly Entry[]): [string | undefined, string][] =>
  items.flatMap((item) => [
    ...(item.link === undefined ? [] : [[item.text, item.link] as [string | undefined, string]]),
    ...links(item.items ?? []),
  ])

// VitePress tests activeMatch against the page's path with a leading slash and no .md:
// guide/getting-started.md is /guide/getting-started, api/index.md is /api/.
const highlights = (activeMatch: string | undefined, path: string) =>
  activeMatch !== undefined && new RegExp(activeMatch).test(path)

const nav = siteNav(VERSION)
const flat = (item: Entry) => links(item.items ?? [])

test('the top level: guides, examples and API reference first, then about, then the way to the tools', () => {
  assert.deepEqual(entries(nav).map((item) => item.text), ['Guides', 'Examples', 'API reference', 'About', 'BPM tools'])
})

test('Guides holds the first page to read, the CLI, the MCP server, the v6 migration, and the changelog under the version', () => {
  assert.deepEqual(flat(menu(nav, 'Guides')), [
    ['Getting started', '/guide/getting-started'],
    ['CLI', '/guide/cli'],
    ['MCP server', '/guide/mcp'],
    ['Migrating to v6', '/guide/migration-v6'],
    ['Changelog', CHANGELOG],
  ])
  assert.equal(menu(nav, 'Guides').items?.find((item) => item.items)?.text, `v${VERSION}`)
})

test('About holds the policies and the project pages', () => {
  assert.deepEqual(flat(menu(nav, 'About')), [
    ['Library privacy', '/privacy'],
    ['Website privacy', `${TOOLS_URL}/website-privacy`],
    ['Security', '/security'],
    ['Contributing', '/contributing'],
    ['Code of conduct', '/code-of-conduct'],
  ])
})

test('each section lights up on its own pages only', () => {
  const lit = (path: string) => entries(nav).filter((item) => highlights(item.activeMatch, path)).map((item) => item.text)
  assert.deepEqual(lit('/guide/mcp'), ['Guides'])
  assert.deepEqual(lit('/examples/react'), ['Examples'])
  assert.deepEqual(lit('/api/functions/createRealtimeBpmAnalyzer'), ['API reference'])
  for (const path of ['/', '/privacy', '/contributing', '/guides']) assert.deepEqual(lit(path), [], path)
  // VitePress tests a group's own links as regexes too, so a child linking to '/' would light Guides everywhere.
  for (const [, link] of flat(menu(nav, 'Guides'))) assert.ok(!highlights(link, '/'), link)
})

test('the pages of the tools\' website open in the same tab', () => {
  const away = [...entries(nav), ...(menu(nav, 'About').items ?? [])].filter((item) => item.link?.startsWith(TOOLS_URL))
  assert.deepEqual(away.map((item) => [item.text, item.target]), [['BPM tools', '_self'], ['Website privacy', '_self']])
})

// Decided on 2026-11-16: the CLI and the MCP server get a generic icon each, and the
// MCP server is named in text. No third-party logo: no terms allow the MCP one.
test('the CLI and MCP entries carry a generic icon, drawn by the theme, in both nav renderings', () => {
  const css = readFileSync(new URL('../.vitepress/theme/custom.css', import.meta.url), 'utf8')
  for (const link of ['/guide/cli', '/guide/mcp']) {
    for (const renderer of ['.VPMenuLink', '.VPNavScreenMenuGroupLink']) {
      assert.ok(css.includes(`${renderer} a[href="${link}"]::before`) || css.includes(`${renderer}[href="${link}"]::before`),
        `${link}: no icon in ${renderer}`)
    }
  }
  assert.ok(!/url\((?!["']?data:image\/svg\+xml)/.test(css), 'an icon must be inline SVG, not a fetched logo')
})
