// What the built site must hold about the house ad. Off, no page carries any part of a box; on,
// only the docs' own pages do, never the musician pages, which are frozen. verify-house-ad.ts runs
// it on the real build; house-ad.test.ts runs it on fixtures.
import { docsPageGroupOf } from '../.vitepress/tools/house-ad.ts'

// What a rendered box leaves in a page: its class, or its link's medium.
const BOX = /class="house-ad\b|utm_medium=house_ad/

export type HouseAdOutput = {
  /** Whether the committed config turns the docs' boxes on: houseAdOn(config, 'developer'). */
  readonly on: boolean
  /** Every file of the build, relative to its root, with forward slashes. */
  readonly paths: readonly string[]
  readonly read: (path: string) => string
}

export function houseAdProblems({ on, paths, read }: HouseAdOutput): string[] {
  const pages = paths.filter((path) => path.endsWith('.html'))
  if (pages.length === 0) return ['no HTML page in the build']
  const withBox = pages.filter((path) => BOX.test(read(path)))
  if (!on) return withBox.map((path) => `${path}: carries a house ad while it is switched off`)
  const problems = withBox
    .filter((path) => docsPageGroupOf(`/${path}`) === null)
    .map((path) => `${path}: carries a house ad, but it is not a docs page`)
  return withBox.length === 0 ? [...problems, 'switched on, yet no docs page carries a house ad'] : problems
}
