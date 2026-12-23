import { defineConfig, type HeadConfig } from 'vitepress'
import { createRequire } from 'module'
import { execFile } from 'node:child_process'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { isUsersOnlyExtensionPage } from './tools/extension-pages'
import { isGuidePage, isNoindexPage, isUnpublishedGuide, SCHEMA_WEB_APPLICATION, siteGraph, techArticle, toolFaqPage } from './tools/site-schema'
import { EDGE_URL, STORE_URL } from './tools/extension-live'
import { siteNav } from './tools/site-nav'
import { fallbackDescription, SITE_DESCRIPTION } from './tools/page-description'
import { EXTENSION_SHARE_IMAGE, excludedSources, extensionHomeHero, extensionPageSchema, llmsWithExtension } from './tools/extension-promo'
import { gaLoaderScript } from './tools/analytics-loader'
import { SITE_URL } from './tools/site-url'
import { houseAdFontPreload, houseAdOn } from './tools/house-ad'
import { HOUSE_AD_BOXES, HOUSE_AD_CONFIG } from './tools/house-ad-config'
import { fetchHouseAd, houseAdAddress, houseAdFiles, writeHouseAd } from './tools/house-ad-files'
import { houseAdPickHead, houseAdVariant } from './tools/house-ad-pick'
import { outlineMarkerPatch } from './tools/outline-marker-patch'

const require = createRequire(import.meta.url)
// The library's version, through its workspace link (packages/realtime-bpm-analyzer)
const pkg = require('realtime-bpm-analyzer/package.json')

// ── Build-time GitHub star count fetch ─────────────────────────────────────
// Runs once when `vitepress dev` or `vitepress build` boots. The value is
// baked into the bundle via `vite.define` below — zero runtime API calls,
// no rate-limit exposure for visitors, no flaky network on shared IPs.
//
// Failure handling: any error (offline CI, GitHub down, rate limited, schema
// drift) resolves to `null`. Components MUST treat `null` as "render without
// the count" and never break. Stale count by hours/days is acceptable —
// next deploy re-bakes it.
async function fetchStarCount(): Promise<number | null> {
  try {
    const res = await fetch('https://api.github.com/repos/dlepaux/realtime-bpm-analyzer', {
      headers: { 'Accept': 'application/vnd.github+json' },
      // Don't hang the build forever if GitHub is slow.
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) {
      console.warn(`[star-count] GitHub API returned ${res.status}; rendering without count`)
      return null
    }
    const data = await res.json() as { stargazers_count?: unknown }
    const count = data.stargazers_count
    return typeof count === 'number' ? count : null
  } catch (err) {
    console.warn('[star-count] fetch failed, rendering without count:', err instanceof Error ? err.message : err)
    return null
  }
}

const GITHUB_STAR_COUNT = await fetchStarCount()

// When a page first landed in git, for a guide's datePublished. VitePress gives the last
// change (pageData.lastUpdated, which the sitemap's lastmod uses too) but not the first.
// Any git failure means the date is unknown, and the schema leaves it out.
const DOCS_DIR = fileURLToPath(new URL('..', import.meta.url))
async function firstCommitTime(file: string): Promise<number | undefined> {
  try {
    const { stdout } = await promisify(execFile)(
      'git', ['log', '--diff-filter=A', '--follow', '--format=%aI', '--', file], { cwd: DOCS_DIR })
    const first = stdout.trim().split('\n').pop()
    return first ? Date.parse(first) : undefined
  } catch {
    return undefined
  }
}

// Copyright year range — first commit landed in 2015. End year auto-updates
// on every build so deployed docs always show the current year.
const COPYRIGHT_START_YEAR = 2015
const COPYRIGHT_END_YEAR = new Date().getFullYear()
const COPYRIGHT_YEARS = COPYRIGHT_END_YEAR > COPYRIGHT_START_YEAR
  ? `${COPYRIGHT_START_YEAR}–${COPYRIGHT_END_YEAR}`
  : `${COPYRIGHT_START_YEAR}`

type ShareImage = { readonly file: string; readonly width: number; readonly height: number; readonly alt: string }
const SITE_SHARE_IMAGE: ShareImage = {
  file: 'realtime-bpm-analyzer-share.png',
  width: 1280,
  height: 640,
  alt: 'The Realtime BPM Analyzer logo and name',
}

// https://vitepress.dev/reference/site-config
/** What a page tells link previews and crawlers about itself. */
function shareHead(url: string, title: string, description: string, image: ShareImage): HeadConfig[] {
  const imageUrl = `${SITE_URL}/${image.file}`
  return [
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { name: 'twitter:title', content: title }],
    ['meta', { name: 'twitter:description', content: description }],
    ['meta', { property: 'og:image', content: imageUrl }],
    ['meta', { property: 'og:image:width', content: String(image.width) }],
    ['meta', { property: 'og:image:height', content: String(image.height) }],
    ['meta', { property: 'og:image:alt', content: image.alt }],
    ['meta', { name: 'twitter:image', content: imageUrl }],
    ['meta', { name: 'twitter:image:alt', content: image.alt }],
  ]
}

// The house ad's box, fixed for a review build, or drawn by each page load.
const HOUSE_AD_VARIANT = houseAdVariant(process.env.HOUSE_AD_VARIANT)

// Where HouseAd.vue imports the house ad's boxes from: fetched by each build with the ad on, never committed.
const HOUSE_AD_FOLDER = fileURLToPath(new URL('./assets/house-ad/', import.meta.url))
async function takeHouseAd(): Promise<void> {
  if (!HOUSE_AD_BOXES) throw new Error('House ad: switched on, but tools/house-ad-config.ts names no version of its boxes')
  const address = houseAdAddress(HOUSE_AD_BOXES.address, process.env.HOUSE_AD_TEST_ADDRESS)
  writeHouseAd(await fetchHouseAd({ ...HOUSE_AD_BOXES, address }), HOUSE_AD_FOLDER, ['200x200', '300x250', 'wide-a', 'wide-b'])
}

export default defineConfig({
  title: "Realtime BPM Analyzer",
  titleTemplate: ":title | Realtime BPM Analyzer",
  // The same words as SITE_DESCRIPTION, written out: home-frozen-text.test.ts pins them here.
  description: "Realtime BPM detection library for the browser — file, microphone, and stream audio. AudioWorklet-native, zero dependencies, TypeScript-first. Includes a free online BPM tool.",

  // Base URL - using root since deployed to www.realtime-bpm-analyzer.com
  base: '/',

  // Clean URLs (remove .html extension)
  cleanUrls: true,

  // Last updated timestamp
  lastUpdated: true,

  // Sitemap generation
  sitemap: {
    hostname: SITE_URL,
    // The pages the browser extension opens are for its users only and
    // carry noindex, so they stay out of the sitemap too. The /extension/ page itself
    // goes in once it is built (see srcExclude). A sitemap lists what should appear in
    // results, so a noindex page has no place in it.
    transformItems: (items) => items.filter((item) => !isUsersOnlyExtensionPage(item.url) && !isNoindexPage(item.url)),
  },
  
  // The /extension/ page exists only once the extension has a store listing.
  // Left out of the build, it has no route, no sitemap entry and no search entry.
  srcExclude: excludedSources(STORE_URL),

  // Ignore dead links for pages we haven't created yet
  ignoreDeadLinks: [],

  // Pass-through to the underlying Vite build. We use `define` to bake the
  // build-time star count into the bundle so the GithubStarSupport component
  // can render it as a literal — no runtime fetch, no rate-limit risk.
  // Switched off, the house ad's tags are taken out as the templates compile, so the pages are built as
  // if they had none. A component that renders null leaves a `<!---->` in the HTML, and one that renders
  // an empty text makes Vue hydrate its neighbour against the wrong element, which loses its listeners.
  vue: {
    template: {
      compilerOptions: {
        nodeTransforms: houseAdOn(HOUSE_AD_CONFIG)
          ? []
          : [(node, context) => {
              if (node.type === 1 && node.tag === 'HouseAdSlot') context.removeNode()
            }],
      },
    },
  },

  vite: {
    plugins: [outlineMarkerPatch(), ...houseAdFiles(houseAdOn(HOUSE_AD_CONFIG), HOUSE_AD_FOLDER, takeHouseAd)],
    define: {
      __GITHUB_STAR_COUNT__: JSON.stringify(GITHUB_STAR_COUNT),
      __HOUSE_AD_VARIANT__: JSON.stringify(houseAdOn(HOUSE_AD_CONFIG) ? HOUSE_AD_VARIANT : 'off'),
    },
    resolve: {
      alias: [
        // VitePress fills the "Last updated" date in only after the page mounts, so the
        // prerendered HTML has an empty <time>. Ours renders the date on the server.
        {
          find: /^.*\/VPDocFooterLastUpdated\.vue$/,
          replacement: fileURLToPath(new URL('./theme/LastUpdated.vue', import.meta.url)),
        },
        // Switched off, the house ad's boxes, stylesheet and font stay out of the build altogether.
        ...(houseAdOn(HOUSE_AD_CONFIG)
          ? []
          : [{
              find: /^.*\/HouseAd(Slot)?\.vue$/,
              replacement: fileURLToPath(new URL('./components/house-ad-off.ts', import.meta.url)),
            }]),
      ],
    },
  },

  // Not in transformPageData's frontmatter.head: VitePress re-creates those tags on a route change, which
  // would run the pick script a second time.
  transformHead: ({ page, assets }) => {
    const pathname = `/${page.replace(/\.md$/, '')}`
    return [
      ...houseAdFontPreload(HOUSE_AD_CONFIG, pathname, assets),
      ...houseAdPickHead(HOUSE_AD_CONFIG, pathname, HOUSE_AD_VARIANT),
    ]
  },

  // What goes live with the extension but can't be a page: public/ would publish the
  // image while the switch is off, and llms.txt is a static file.
  buildEnd({ outDir }) {
    if (!STORE_URL) return
    const assets = fileURLToPath(new URL('./assets/extension/', import.meta.url))
    copyFileSync(join(assets, EXTENSION_SHARE_IMAGE.file), join(outDir, EXTENSION_SHARE_IMAGE.file))
    const llms = join(outDir, 'llms.txt')
    writeFileSync(llms, llmsWithExtension(readFileSync(llms, 'utf8')))
  },

  // Per-page canonical + og:url + per-page og/twitter title/description.
  //
  // Canonical: GitHub Pages serves the same file at both `/foo.html` and
  // `/foo`, so without a canonical tag Google treats the two as duplicates
  // and demotes one ("Crawled, currently not indexed" in GSC). The canonical
  // always points to the cleanUrls form on the apex host.
  //
  // OG/Twitter title + description: injected per-page from the page's own
  // frontmatter, falling back to the site-wide defaults below when a page
  // doesn't set them. We deliberately do NOT also emit these from the
  // global `head:` array — OpenGraph crawlers use the first occurrence of
  // a property, so a duplicate would pin every inner page to the home-page
  // value and defeat the per-page descriptions.
  async transformPageData(pageData) {
    const slug = pageData.relativePath
      .replace(/(^|\/)index\.md$/, '$1')
      .replace(/\.md$/, '')
    const canonical = `${SITE_URL}/${slug}`

    const SITE_NAME = 'Realtime BPM Analyzer'
    const DEFAULT_OG_TITLE = 'Realtime BPM Analyzer — Web Audio BPM Detection Library'

    const pageTitle = pageData.frontmatter.title as string | undefined
    // A page that can't carry frontmatter (the API reference, the copied root files) gets
    // a description of its own rather than the site's: see tools/page-description.ts.
    const pageDesc = (pageData.frontmatter.description as string | undefined)
      ?? fallbackDescription(pageData.relativePath, pageData.title)
    // VitePress writes <meta name="description"> from pageData.description.
    if (pageDesc) pageData.description = pageDesc

    // A page that opts out of the title template has already written its full title.
    const ogTitle = pageTitle && pageData.frontmatter.titleTemplate === false
      ? pageTitle
      : pageTitle
      ? `${pageTitle} | ${SITE_NAME}`
      : DEFAULT_OG_TITLE
    const ogDesc = pageDesc ?? SITE_DESCRIPTION

    // Schema.org @graph, one <script> tag per page: see tools/site-schema.ts for what
    // goes where. Google reads @graph members independently.
    const isHome = pageData.relativePath === 'index.md'
    const graph: object[] = siteGraph(pageData.relativePath)

    // Tool pages (tap tempo, BPM to ms, metronome) describe themselves in
    // frontmatter: `tool:` becomes their WebApplication and `faq:` their
    // FAQPage. ToolFaq.vue renders the same `faq:` list on the page, which is
    // what keeps the markup valid: Google requires the answers to be visible.
    const tool = pageData.frontmatter.tool as { name: string; featureList: string[] } | undefined
    const faq = pageData.frontmatter.faq as { q: string; a: string }[] | undefined
    if (tool) {
      graph.push({
        ...SCHEMA_WEB_APPLICATION,
        name: tool.name,
        description: ogDesc,
        url: canonical,
        featureList: tool.featureList,
      })
    }
    if (faq?.length) graph.push(toolFaqPage(faq))

    const isGuide = isGuidePage(pageData.relativePath)
    if (isGuide) {
      graph.push(techArticle({
        headline: pageTitle ?? pageData.title,
        description: ogDesc,
        url: canonical,
        modified: pageData.lastUpdated,
        published: await firstCommitTime(pageData.filePath),
      }))
    }

    if (STORE_URL && pageData.relativePath === 'extension/index.md') {
      graph.push(extensionPageSchema(STORE_URL, canonical, ogDesc, EDGE_URL))
    }
    if (isHome) pageData.frontmatter.homeHero = extensionHomeHero(pageData.frontmatter.homeHero, STORE_URL)

    // Emitted per page, not from `head:` below: crawlers use the first occurrence, so a
    // global tag would pin every page to the site's image.
    const shareImage = STORE_URL && pageData.relativePath === 'extension/index.md'
      ? EXTENSION_SHARE_IMAGE
      : SITE_SHARE_IMAGE

    pageData.frontmatter.head ??= []
    // A guide whose package isn't published yet stays unindexed (UNPUBLISHED_GUIDES in
    // tools/site-schema.ts, empty while every guide's package is published).
    if (isUnpublishedGuide(pageData.relativePath)) {
      pageData.frontmatter.head.push(['meta', { name: 'robots', content: 'noindex' }])
    }
    // Emitted per page, not from `head:` below: crawlers use the first occurrence.
    pageData.frontmatter.head.push(
      ['meta', { property: 'og:type', content: isGuide ? 'article' : 'website' }],
      ...shareHead(canonical, ogTitle, ogDesc, shareImage),
    )
    // A page with nothing to describe gets no script, rather than an empty @graph.
    if (graph.length) {
      pageData.frontmatter.head.push(['script', { type: 'application/ld+json' }, JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
      })])
    }
  },
  
  head: [
    // Google Analytics 4 through gtag.js, on the production host only: see
    // tools/analytics-loader.ts for the internal-traffic flag and the page_view rule.
    ['script', {}, gaLoaderScript()],
    ['meta', { name: 'theme-color', content: '#646cff' }],
    ['meta', { property: 'og:locale', content: 'en_US' }],
    ['meta', { property: 'og:site_name', content: 'Realtime BPM Analyzer' }],
    // og:url, og:title, og:description, og:image, twitter:title,
    // twitter:description and twitter:image are injected per-page via transformPageData so each URL is
    // self-canonical and each page surfaces its own meta.
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['link', { rel: 'icon', type: 'image/png', href: '/favicon/favicon-96x96.png', sizes: '96x96' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon/favicon.svg' }],
    ['link', { rel: 'shortcut icon', href: '/favicon/favicon.ico' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/favicon/apple-touch-icon.png' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: 'Realtime BPM Analyzer' }],
    ['link', { rel: 'manifest', href: '/favicon/site.webmanifest'}],
    // Structured data is injected per-page from transformPageData: see tools/site-schema.ts.
  ],


  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    logo: '/logo.svg',
    
    // Built from data in tools/site-nav.ts, gated on the extension switch.
    nav: siteNav(STORE_URL, pkg.version),

    // VitePress's own 404 quotes a proverb and offers no way on.
    notFound: {
      title: 'Page not found',
      quote: 'This address has no page, or the page has moved. The BPM finder and the free tools start from the home page.',
      // The link's accessible name: the visible text, so voice control finds it by what it says.
      linkLabel: 'Back to the BPM finder',
      linkText: 'Back to the BPM finder',
    },

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'What is Realtime BPM Analyzer?', link: '/guide/introduction' },
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'Core Concepts', link: '/guide/core-concepts' }
          ]
        },
        {
          text: 'Tutorials',
          items: [
            { text: 'Realtime BPM Detection in the Browser', link: '/guide/realtime-bpm-detection' },
            { text: 'Detect BPM from a Microphone', link: '/guide/bpm-from-microphone' },
            { text: 'Beat Detection with Web Audio', link: '/guide/beat-detection-web-audio' },
            { text: 'useBpm — A React Hook for BPM Detection', link: '/guide/react-bpm-hook' }
          ]
        },
        // Platforms, internals and upgrades in groups of their own: one
        // "Advanced" group of eleven mixed what a reader looks for with how it works.
        {
          text: 'Other platforms',
          items: [
            { text: 'BPM Detection in Node.js', link: '/guide/node' },
            { text: 'BPM Detection from the Command Line', link: '/guide/cli' },
            { text: 'MCP Server for AI Assistants', link: '/guide/mcp' },
            { text: 'BPM Detection in Java, Kotlin and Android', link: '/guide/java' },
            { text: 'BPM Detection in Python', link: '/guide/python' },
            { text: 'BPM Detection in C#, Unity and Godot', link: '/guide/csharp' },
            { text: 'BPM Detection in Swift', link: '/guide/swift' }
          ]
        },
        {
          text: 'Advanced',
          items: [
            { text: 'How It Works', link: '/guide/how-it-works' },
            { text: 'Performance Tips', link: '/guide/performance' },
            { text: 'Browser Compatibility', link: '/guide/browser-compatibility' },
            { text: 'Strict CSP and Browser Extensions', link: '/guide/strict-csp' }
          ]
        },
        {
          text: 'Upgrading',
          items: [
            { text: 'Migration Guide (v5 → v6)', link: '/guide/migration-v6' },
            { text: 'Migration Guide (v4 → v5)', link: '/guide/migration-v5' }
          ]
        }
      ],
      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Basic Usage', link: '/examples/basic-usage' },
            { text: 'Streaming Audio', link: '/examples/streaming-audio' },
            { text: 'Microphone Input', link: '/examples/microphone-input' }
          ]
        },
        {
          text: 'Framework Integration',
          items: [
            { text: 'React', link: '/examples/react' },
            { text: 'Vue', link: '/examples/vue' }
          ]
        }
      ]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/dlepaux/realtime-bpm-analyzer' },
      { icon: 'npm', link: 'https://www.npmjs.com/package/realtime-bpm-analyzer' }
    ],

    footer: {
      message: 'Released under the Apache License 2.0 · <a href="/website-privacy">Website privacy</a>',
      copyright: `Copyright © ${COPYRIGHT_YEARS} <a href="https://david.lepaux.com">David Lepaux</a>`,
    },

    search: {
      provider: 'local'
    },

    editLink: {
      pattern: 'https://github.com/dlepaux/realtime-bpm-analyzer/edit/main/docs/:path',
      text: 'Edit this page on GitHub'
    }
  }
})
