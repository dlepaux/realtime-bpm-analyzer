// What the docs say about Tessarel, the key detection SDK their maker also builds: which pages say it, where
// on the page, and where the link leads. It is part of the page: our own words and styles, in the prerendered
// HTML, with no request before a click and nothing stored on the device.
// Pure and import-light so node --test runs it.
import type { MarkdownRenderer } from 'vitepress'

/** The groups of pages that say it. The BPM tools' website has groups of its own, sent under the same event names. */
export const TESSAREL_GROUPS = ['guide', 'api', 'examples', 'cli', 'mcp'] as const
export type TessarelGroup = (typeof TESSAREL_GROUPS)[number]

/** The page the link leads to, by the name the reports give it, with the look of the panel it is in. */
export const TESSAREL_VERSION = 'music_apps_a_blue'
/** Where on the page it is: under the opening. */
export const TESSAREL_PLACEMENT = 'tessarel_top'

/** The link. utm_content is `<group>-<place>-<version>`, such as `guide-top-music_apps_a_blue`. */
export function tessarelLink(group: TessarelGroup): string {
  const link = new URL('https://tessarel.io/music-apps')
  link.searchParams.set('utm_source', 'realtime-bpm-analyzer.com')
  link.searchParams.set('utm_medium', 'referral')
  // The website's campaign name, so one report covers both.
  link.searchParams.set('utm_campaign', 'tessarel_waitlist')
  link.searchParams.set('utm_content', `${group}-top-${TESSAREL_VERSION}`)
  return link.href
}

/** What the events say: names from the lists above, never the address. */
export const tessarelParams = (group: TessarelGroup) =>
  ({ placement: TESSAREL_PLACEMENT, page_group: group, page_version: TESSAREL_VERSION }) as const

/** The group of a page's source file, or null for a page that doesn't say it: the front page, the copied root files. */
export function groupOfPage(file: string): TessarelGroup | null {
  if (file === 'guide/cli.md') return 'cli'
  if (file === 'guide/mcp.md') return 'mcp'
  const [, folder] = /^(guide|api|examples)\/./.exec(file) ?? []
  return TESSAREL_GROUPS.find((group) => group === folder) ?? null
}

type Tokens = Parameters<MarkdownRenderer['renderer']['render']>[0]

/** The index just past the top-level block that starts at `start`. */
function endOfBlock(tokens: Tokens, start: number): number {
  let depth = 0
  for (let index = start; index < tokens.length; index++) {
    depth += tokens[index]!.nesting
    if (depth === 0) return index + 1
  }
  return tokens.length
}

/**
 * Where a page's opening ends. A guide opens with one paragraph, and with the block under it when the
 * paragraph announces one ("It is on PyPI:"). A reference page opens with a signature, its source and a
 * description, so its opening is all that comes before its first section.
 */
function endOfOpening(tokens: Tokens, group: TessarelGroup): number {
  const title = tokens.findIndex((token) => token.type === 'heading_close' && token.tag === 'h1')
  const find = (type: string, tag: string) =>
    tokens.findIndex((token, index) => index > title && token.level === 0 && token.type === type && token.tag === tag)
  const section = find('heading_open', 'h2')
  const beforeSection = section === -1 ? tokens.length : section
  const paragraph = find('paragraph_open', 'p')
  if (group === 'api' || paragraph === -1 || paragraph > beforeSection) return beforeSection
  const end = endOfBlock(tokens, paragraph)
  return tokens[paragraph + 1]!.content.endsWith(':') ? endOfBlock(tokens, end) : end
}

/** Puts <TessarelNote> under the opening of each page that says it, so no page has to write it. */
export function tessarelNotes(md: MarkdownRenderer): void {
  md.core.ruler.push('tessarel-note', (state) => {
    const group = groupOfPage(String(state.env?.relativePath ?? ''))
    if (!group) return
    const note = new state.Token('html_block', '', 0)
    note.content = `<TessarelNote group="${group}" />\n`
    state.tokens.splice(endOfOpening(state.tokens, group), 0, note)
  })
}
