// What the built site must hold about the house ad. Off, no file carries any part of a box. On, the
// docs' own pages carry theirs, the home and each tool page carry both boxes of the A/B test with the
// script that draws one, and no other page carries any. verify-house-ad.ts runs it on the real build;
// house-ad.test.ts runs it on fixtures.
import { MUSICIAN_PLACEMENTS, docsPageGroupOf, houseAdContent, musicianPageGroupOf } from '../.vitepress/tools/house-ad.ts'

// What a rendered box leaves in a page: its class, or its link's medium.
const BOX = /class="house-ad\b|utm_medium=house_ad/
// What the slot and the test's pick leave in a script or a stylesheet, and the file name of the boxes' font.
const TRACE = /house-ad-(?:slot|b)\b/
const FONT = /archivo-ad[^/]*\.woff2$/
const LICENCE = /archivo-ad[^/]*OFL\.txt$/
// Without it a first visit draws the box in Arial (houseAdFontPreload).
const PRELOAD = /<link rel="preload" href="[^"]*archivo-ad[^"]*\.woff2"/
// The boxes' stylesheet is part of the site's own, and loads the font from this site.
const STYLESHEET = /<link rel="[^"]*\bstylesheet" href="\/([^"]+)"/g
const FONT_RULE = /url\(["']?\/assets\/archivo-ad[^/)]*\.woff2["']?\)/

// The random draw, as VitePress minifies it. A build fixed to one box for a review (HOUSE_AD_VARIANT)
// has another line, and must not ship.
const PICK = /classList\.toggle\(["']house-ad-b["'],\s*Math\.random\(\)\s*>=\s*0?\.5\)/

export type HouseAdOutput = {
  /** Whether the committed config turns the boxes on: houseAdOn(config). */
  readonly on: boolean
  /** Every file of the build, relative to its root, with forward slashes. */
  readonly paths: readonly string[]
  readonly read: (path: string) => string
}

/** What is wrong with the test's two boxes on the home or a tool page. */
function pairProblems(path: string, pageGroup: string, html: string): string[] {
  const found = [...html.matchAll(/utm_content=([\w-]+)/g)].map(([, content]) => content)
  const expected = MUSICIAN_PLACEMENTS.map((placement) => houseAdContent(pageGroup, placement, 'wide'))
  return [
    ...(found.join() === expected.join() ? [] : [`${path}: carries the boxes ${found.join(', ') || 'none'}, not ${expected.join(', ')}`]),
    // Before the body, or the first paint shows box A whatever is drawn.
    ...(PICK.test(html.split('</head>')[0] ?? '') ? [] : [`${path}: does not draw a box at random in its head`]),
  ]
}

export function houseAdProblems({ on, paths, read }: HouseAdOutput): string[] {
  const pages = paths.filter((path) => path.endsWith('.html'))
  if (pages.length === 0) return ['no HTML page in the build']
  const withBox = pages.filter((path) => BOX.test(read(path)))
  if (!on) {
    const shipped = paths.filter((path) => FONT.test(path) || (/\.(?:js|css)$/.test(path) && TRACE.test(read(path))))
    return [...withBox, ...shipped].map((path) => `${path}: carries a house ad while it is switched off`)
  }
  const pairs = pages.flatMap((path) => {
    const pageGroup = musicianPageGroupOf(`/${path}`)
    return pageGroup === null ? [] : [{ path, pageGroup }]
  })
  const problems = pairs.flatMap(({ path, pageGroup }) => pairProblems(path, pageGroup, read(path)))
  problems.push(
    ...withBox
      .filter((path) => docsPageGroupOf(`/${path}`) === null && !pairs.some((pair) => pair.path === path))
      .map((path) => `${path}: carries a house ad, but is not a page that shows one`),
  )
  problems.push(
    ...withBox.filter((path) => !PRELOAD.test(read(path))).map((path) => `${path}: carries a house ad, but does not preload its font`),
    ...pages.filter((path) => !withBox.includes(path) && PRELOAD.test(read(path))).map((path) => `${path}: preloads the house ad's font, but carries no box`),
  )
  const styled = (path: string) => [...read(path).matchAll(STYLESHEET)].some(([, sheet]) => FONT_RULE.test(read(sheet ?? '')))
  problems.push(...withBox.filter((path) => !styled(path)).map((path) => `${path}: carries a house ad, but not its stylesheet`))
  if (!paths.some((path) => LICENCE.test(path))) problems.push("the licence of the house ad's font is not in the build")
  const docsBox = withBox.some((path) => docsPageGroupOf(`/${path}`) !== null)
  return docsBox ? problems : [...problems, 'switched on, yet no docs page carries a house ad']
}
