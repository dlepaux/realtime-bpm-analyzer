// What the built site must hold about the house ad. Off, no file carries any part of a box. On, the
// guides, the API reference and the examples carry theirs, and no other page carries any.
// verify-house-ad.ts runs it on the real build; house-ad.test.ts runs it on fixtures.
import type { BuiltSite } from './built-site.ts'
import { pageGroupOf } from '../.vitepress/tools/house-ad.ts'

// What a rendered box leaves in a page: its class, or its link's medium.
const BOX = /class="maker-box\b|utm_medium=house_ad/
// What the component leaves in a script (its class, quoted) or a stylesheet (its selector), and the
// file name of the boxes' font.
const TRACE = /["'`.]maker-box\b/
const FONT = /maker-font[^/]*\.woff2$/
const LICENCE = /maker-font[^/]*OFL\.txt$/
// Without it a first visit draws the box in Arial (houseAdFontPreload).
const PRELOAD = /<link rel="preload" href="[^"]*maker-font[^"]*\.woff2"/
// The boxes' stylesheet is part of the site's own, and loads the font from this site.
const STYLESHEET = /<link rel="[^"]*\bstylesheet" href="\/([^"]+)"/g
// The runnable examples are pages of their own, built outside VitePress.
const RUNNABLE = /^examples\/\d\d-/
const FONT_RULE = /url\(["']?\/assets\/maker-font[^/)]*\.woff2["']?\)/

// One box, from its own tag to its end, found by its link, so that no name it takes hides it from the check.
const WHOLE_BOX = /<aside\b(?:(?!<\/?aside\b).)+utm_medium=house_ad(?:(?!<\/?aside\b).)+<\/aside>/gs
const LINK = /utm_medium=house_ad/g
const NAMES = /\s(?:class|id)="([^"]*)"/g
// "ad" as a word of its own, or as one of a camelCase name.
const AD = /(?:^|[^a-zA-Z])[aA][dD][sS]?(?![a-z])|[a-z]Ads?(?![a-z])/
// The class of the boxes' own markup, which is pinned by checksum.
const PINNED = 'tsl-ad'
// The hash VitePress puts in a file's name, which can spell anything.
const HASH = /\.[\w-]{8}(?=\.(?:lean\.)?\w+$)/

/**
 * What is named after an ad in the build: a class or an id of a box, by page, or a file served beside its
 * stylesheet. A page's own chunk is left out: it has the page's name.
 */
function namedAfterAnAd(withBox: readonly string[], { paths, read }: BuiltSite): string[] {
  const problems = withBox.flatMap((path) => {
    const html = read(path)
    const boxes = html.match(WHOLE_BOX) ?? []
    if (boxes.length !== html.match(LINK)?.length) return [`${path}: carries a house ad, but not in an <aside> whose names can be read`]
    const names = boxes.flatMap((box) => [...box.matchAll(NAMES)].flatMap(([, list = '']) => list.split(/\s+/)))
    return [...new Set(names)]
      .filter((name) => name !== PINNED && AD.test(name))
      .map((name) => `${path}: names its box after an ad: ${name}`)
  })
  const served = paths.filter((path) => path.startsWith('assets/') && !path.includes('.md.') && AD.test(path.replace(HASH, '')))
  return [...problems, ...served.map((path) => `${path}: a served file named after an ad`)]
}

export type HouseAdOutput = BuiltSite & {
  /** Whether the committed config turns the boxes on: houseAdOn(config). */
  readonly on: boolean
}

export function houseAdProblems({ on, paths, read }: HouseAdOutput): string[] {
  const pages = paths.filter((path) => path.endsWith('.html'))
  if (pages.length === 0) return ['no HTML page in the build']
  const withBox = pages.filter((path) => BOX.test(read(path)))
  if (!on) {
    const shipped = paths.filter((path) => FONT.test(path) || (/\.(?:js|css)$/.test(path) && TRACE.test(read(path))))
    return [...withBox, ...shipped].map((path) => `${path}: carries a house ad while it is switched off`)
  }
  const problems = withBox
    .filter((path) => pageGroupOf(`/${path}`) === null)
    .map((path) => `${path}: carries a house ad, but is not a page that shows one`)
  problems.push(
    ...withBox.filter((path) => !PRELOAD.test(read(path))).map((path) => `${path}: carries a house ad, but does not preload its font`),
    ...pages.filter((path) => !withBox.includes(path) && PRELOAD.test(read(path))).map((path) => `${path}: preloads the house ad's font, but carries no box`),
  )
  const styled = (path: string) => [...read(path).matchAll(STYLESHEET)].some(([, sheet]) => FONT_RULE.test(read(sheet ?? '')))
  problems.push(...withBox.filter((path) => !styled(path)).map((path) => `${path}: carries a house ad, but not its stylesheet`))
  if (!paths.some((path) => LICENCE.test(path))) problems.push("the licence of the house ad's font is not in the build")
  problems.push(...namedAfterAnAd(withBox, { paths, read }))
  const without = pages.filter((path) => pageGroupOf(`/${path}`) !== null && !RUNNABLE.test(path) && !withBox.includes(path))
  return [...problems, ...without.map((path) => `${path}: switched on, yet it carries no house ad`)]
}
