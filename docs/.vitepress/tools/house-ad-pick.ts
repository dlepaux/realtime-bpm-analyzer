// The house ad's A/B test on the home and the tool pages: each page load shows box A (`ad_section`,
// between two sections) or box B (`ad_tool`, right under the tool), half and half. Nothing is stored
// or sent to pick: a returning visitor may see both. The musician app runs the same test.
//
// Both boxes are in the prerendered HTML. A script in the head draws before the first paint and puts
// a class on <html> for B, and HouseAdSlot.vue hides the other box with display: none. So nothing
// flashes or moves, and the hidden box can't be focused, read out or counted as seen. Without
// JavaScript there is no class, and A shows. A page the router opens runs no head script, so
// Layout.vue draws again on each route change.
//
// `HOUSE_AD_VARIANT=a npm run build -w docs` (or b) fixes the box, for a review. No address can.
// `npm run dev` runs no transformHead, so there the first page shows A unless the box is fixed.
//
// To end the test: delete this file; its lines in config.ts (houseAdPickHead, __HOUSE_AD_VARIANT__),
// Layout.vue (the watch), vite-env.d.ts, eslint.config.js and scripts/house-ad-output.ts; the "A/B test"
// rules in HouseAdSlot.vue; and its tests in scripts/house-ad.test.ts and analytics-contract.e2e.ts. Then
// the losing place: its <HouseAdSlot> lines in Layout.vue and the tool pages, its box in HouseAd.vue and
// config.ts, and its name in HOUSE_AD_PLACEMENTS and MUSICIAN_PLACEMENTS.
// Pure and import-light so node --test runs it.
import { houseAdOn, musicianPageGroupOf, type HouseAdConfig } from './house-ad.ts'

/** What a build shows: a draw per page load, or one box, fixed. */
export type HouseAdVariant = 'draw' | 'a' | 'b'

const B_CLASS = 'house-ad-b'
const HALF = 0.5

/** The build's variant, from the HOUSE_AD_VARIANT environment variable. Unset, each page load draws. */
export function houseAdVariant(setting: string | undefined): HouseAdVariant {
  if (!setting) return 'draw'
  if (setting !== 'a' && setting !== 'b') throw new Error(`HOUSE_AD_VARIANT is a or b, not '${setting}'`)
  return setting
}

/** The head script's draw, as text: it must run before the first paint, so before the site's code. */
export function houseAdPickSnippet(variant: HouseAdVariant): string {
  const isB = variant === 'draw' ? `Math.random()>=${HALF}` : String(variant === 'b')
  return `document.documentElement.classList.toggle('${B_CLASS}',${isB})`
}

/** The same draw for a page the router opens, where no head script runs. */
export function pickHouseAd(root: Pick<Element, 'classList'>, variant: HouseAdVariant, random: () => number = Math.random): void {
  root.classList.toggle(B_CLASS, variant === 'draw' ? random() >= HALF : variant === 'b')
}

/** The head script's tag for a page that carries the two boxes, else nothing. */
export function houseAdPickHead(config: HouseAdConfig, pathname: string, variant: HouseAdVariant): ['script', Record<string, string>, string][] {
  return houseAdOn(config) && musicianPageGroupOf(pathname) !== null ? [['script', {}, houseAdPickSnippet(variant)]] : []
}
