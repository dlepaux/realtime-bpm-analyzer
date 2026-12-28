// What the built site must hold about the house ad. Off, no file carries any part of a box. On, the
// guides, the API reference and the examples carry theirs, and no other page carries any.
// verify-house-ad.ts runs it on the real build; house-ad.test.ts runs it on fixtures.
import type { BuiltSite } from './built-site.ts'
import { pageGroupOf } from '../.vitepress/tools/house-ad.ts'

// What a rendered box leaves in a page: its class, or its link's medium.
const BOX = /class="house-ad\b|utm_medium=house_ad/
// What the component leaves in a script (its class, quoted) or a stylesheet (its selector), and the
// file name of the boxes' font. contributing.md names the check itself in prose, which is no box.
const TRACE = /["'`.]house-ad\b/
const FONT = /archivo-ad[^/]*\.woff2$/
const LICENCE = /archivo-ad[^/]*OFL\.txt$/
// Without it a first visit draws the box in Arial (houseAdFontPreload).
const PRELOAD = /<link rel="preload" href="[^"]*archivo-ad[^"]*\.woff2"/
// The boxes' stylesheet is part of the site's own, and loads the font from this site.
const STYLESHEET = /<link rel="[^"]*\bstylesheet" href="\/([^"]+)"/g
// The runnable examples are pages of their own, built outside VitePress.
const RUNNABLE = /^examples\/\d\d-/
const FONT_RULE = /url\(["']?\/assets\/archivo-ad[^/)]*\.woff2["']?\)/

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
  const without = pages.filter((path) => pageGroupOf(`/${path}`) !== null && !RUNNABLE.test(path) && !withBox.includes(path))
  return [...problems, ...without.map((path) => `${path}: switched on, yet it carries no house ad`)]
}
