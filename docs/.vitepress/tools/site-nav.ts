// The docs' top navigation. VitePress renders this one list on the desktop bar and in the mobile
// menu. The CLI, the MCP server and "Migrating to v6" are in Guides next to the first page to read;
// every other guide is one click further, in the sidebar. The theme draws the CLI's and the MCP
// server's generic icons (custom.css).
import type { DefaultTheme } from 'vitepress'
import { TOOLS_URL } from './site-url.ts'

const CHANGELOG = 'https://github.com/dlepaux/realtime-bpm-analyzer/blob/main/packages/realtime-bpm-analyzer/changelog.md'

/** The nav for this build. The library's `version` heads the changelog, where it is what a reader compares. */
export function siteNav(version: string): DefaultTheme.NavItem[] {
  return [
    {
      text: 'Guides',
      // Tested against the page's path, so the menu lights up on every guide.
      activeMatch: '^/guide/',
      items: [
        { text: 'Getting started', link: '/guide/getting-started' },
        { text: 'CLI', link: '/guide/cli' },
        { text: 'MCP server', link: '/guide/mcp' },
        { text: 'Migrating to v6', link: '/guide/migration-v6' },
        { text: `v${version}`, items: [{ text: 'Changelog', link: CHANGELOG }] },
      ],
    },
    { text: 'Examples', link: '/examples/basic-usage', activeMatch: '^/examples/' },
    { text: 'API reference', link: '/api/', activeMatch: '^/api/' },
    {
      text: 'About',
      items: [
        { text: 'Library privacy', link: '/privacy' },
        { text: 'Website privacy', link: `${TOOLS_URL}/website-privacy`, target: '_self' },
        { text: 'Security', link: '/security' },
        { text: 'Contributing', link: '/contributing' },
        { text: 'Code of conduct', link: '/code-of-conduct' },
      ],
    },
    // The same project's other site, so it opens in the same tab.
    { text: 'BPM tools', link: `${TOOLS_URL}/`, target: '_self' },
  ]
}
