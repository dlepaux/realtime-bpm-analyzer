// The site's schema.org data, and which page gets which. Pure and import-light so
// `npm test` runs it with node --test.
//
//   - SoftwareSourceCode: the open-source library, on the pages about it. It isn't what
//     a legal page describes, and Google asks that markup represent the page.
//   - WebSite: on the front page, where Google reads the site's name for search results.
//   - TechArticle: each guide, with its author and the git date of its last change.
//
// `sameAs` links resolve the project's identity across GitHub, npm and LinkedIn, so
// search and AI engines treat them as one entity rather than three strings.

import { SITE_URL } from './site-url.ts'

const SITE = `${SITE_URL}/`

// One person writes, maintains and publishes the docs and the library.
const AUTHOR = {
  '@type': 'Person',
  name: 'David Lepaux',
  url: 'https://david.lepaux.com',
  sameAs: [
    'https://github.com/dlepaux',
    'https://www.npmjs.com/~dlepaux',
    'https://www.linkedin.com/in/david-lepaux',
  ],
}

const SCHEMA_SOFTWARE_SOURCE_CODE = {
  '@type': 'SoftwareSourceCode',
  name: 'Realtime BPM Analyzer',
  description: 'Zero-dependency TypeScript library for detecting beats-per-minute (BPM) of audio or video sources in real time in the browser.',
  url: SITE,
  codeRepository: 'https://github.com/dlepaux/realtime-bpm-analyzer',
  sameAs: [
    'https://www.npmjs.com/package/realtime-bpm-analyzer',
  ],
  programmingLanguage: ['TypeScript', 'JavaScript'],
  runtimePlatform: 'Browser',
  license: 'https://spdx.org/licenses/Apache-2.0',
  author: AUTHOR,
}

const SCHEMA_WEB_SITE = {
  '@type': 'WebSite',
  name: 'Realtime BPM Analyzer',
  url: SITE,
}

const LIBRARY_PAGE = /^(guide|examples|api)\//

/** The schemas a page always carries, by its source path relative to docs/. */
export function siteGraph(relativePath: string): object[] {
  if (relativePath === 'index.md') {
    return [SCHEMA_WEB_SITE, SCHEMA_SOFTWARE_SOURCE_CODE]
  }
  return LIBRARY_PAGE.test(relativePath) ? [SCHEMA_SOFTWARE_SOURCE_CODE] : []
}

/**
 * Guides for packages that aren't published yet. Their pages are noindex and out of the
 * sitemap, the sidebar, the search and llms.txt. Empty since the C# and Swift
 * guides left it with the pipeline that publishes their ports, as the Java and Python
 * guides did when their ports reached Maven Central and PyPI, and the CLI and MCP guides when
 * both reached npm.
 * The machinery stays for a future package whose guide lands before its release.
 */
export const UNPUBLISHED_GUIDES: readonly string[] = []

/** A page's path without its leading slash, `.md` or `.html`: `guide/cli`. */
function pagePath(urlOrSource: string): string {
  return urlOrSource.replace(/^\//, '').replace(/\.(md|html)$/, '')
}

/** True for a guide whose package isn't published yet, by URL or by source path. */
export function isUnpublishedGuide(urlOrSource: string): boolean {
  return UNPUBLISHED_GUIDES.includes(pagePath(urlOrSource))
}

/**
 * True for a sitemap URL whose page is noindex: docs/readme.md, the docs' own developer
 * notes, published because everything under docs/ is, and the unpublished guides.
 */
export function isNoindexPage(url: string): boolean {
  return pagePath(url) === 'readme' || isUnpublishedGuide(url)
}

/** True for a guide page, which is an article: og:type article and a TechArticle. */
export function isGuidePage(relativePath: string): boolean {
  return relativePath.startsWith('guide/') && !isUnpublishedGuide(relativePath)
}

/** A git timestamp as an ISO date, or undefined when git had none (an uncommitted file). */
export function isoDate(timestamp: number | undefined): string | undefined {
  return timestamp && Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : undefined
}

/**
 * A page's date as readers see it: "November 3, 2026". Formatted in UTC so the server
 * HTML and the browser agree, which lets the date ship in the prerendered page.
 */
export function readableDate(timestamp: number | undefined): string | undefined {
  if (!isoDate(timestamp)) return undefined
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(timestamp)
}

type ArticleFacts = {
  readonly headline: string
  readonly description: string
  readonly url: string
  /** Git timestamps in ms, the same source the sitemap's lastmod uses. */
  readonly modified?: number
  readonly published?: number
}

/** The TechArticle for a guide. Dates git doesn't know are left out, never guessed. */
export function techArticle({ headline, description, url, modified, published }: ArticleFacts) {
  const dateModified = isoDate(modified)
  const datePublished = isoDate(published)
  return {
    '@type': 'TechArticle',
    headline,
    description,
    url,
    mainEntityOfPage: url,
    inLanguage: 'en',
    author: AUTHOR,
    publisher: AUTHOR,
    ...(datePublished === undefined ? {} : { datePublished }),
    ...(dateModified === undefined ? {} : { dateModified }),
  }
}
