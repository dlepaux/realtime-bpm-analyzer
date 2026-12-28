// The house ad: our own box, our own markup, and a plain link to a sister product. No third-party
// script, no cookie and no consent banner, so the library's privacy promise is untouched. Each box
// has a fixed size that the prerendered HTML already reserves, so it never moves the page (CLS 0).
//
// The guides, the API reference and the examples carry it, in one of two fixed sizes by the window's width.
//
// It renders only when house-ad-config.ts turns it on with an https destination and a campaign.
// Until then no page carries a box, a link or a line of it.
//
// The boxes themselves are fetched whole when the site builds (house-ad-files.ts). This module only gives
// each its link.
//
// Everything a report reads comes from the closed sets below, never from the address: the page's
// group, the box's place and its size. They make up both the link's utm_content and the events'
// params, so a sign-up and a click read against each other per placement.
// Pure and import-light so node --test runs it.

/**
 * The groups of pages a box can sit on. The BPM tools' website has groups of its own, sent under the
 * same event names, so the two hosts' reports add up.
 */
export const HOUSE_AD_PAGE_GROUPS = ['guide', 'api', 'examples', 'cli', 'mcp'] as const
export type HouseAdPageGroup = (typeof HOUSE_AD_PAGE_GROUPS)[number]

/** Where a box sits: the top of the aside (from 1280px, where the theme shows it), or inline in the page's flow. */
export const HOUSE_AD_PLACEMENTS = ['ad_aside', 'ad_inline'] as const
export type HouseAdPlacement = (typeof HOUSE_AD_PLACEMENTS)[number]

/** The box formats, each its own drawing: width by height in CSS pixels. */
export const HOUSE_AD_CREATIVES = ['200x200', '300x250'] as const
export type HouseAdCreative = (typeof HOUSE_AD_CREATIVES)[number]

/** The tags every box's link carries. The campaign names the destination, so the config holds it. */
export const HOUSE_AD_UTM = { utm_source: 'realtime-bpm-analyzer.com', utm_medium: 'house_ad' } as const

/** A campaign's shape: lowercase words joined by underscores, never an address. */
export const CAMPAIGN_PATTERN = /^[a-z][a-z0-9_]{0,59}$/

export type HouseAdConfig = {
  /** The switch. Off, nothing renders, whatever else is set. */
  readonly enabled: boolean
  /** Where the box leads, https only, without UTM: the link adds its own. */
  readonly destination: string | null
  /** The link's utm_campaign. */
  readonly campaign: string | null
}

export type HouseAd = {
  readonly href: string
  readonly pageGroup: HouseAdPageGroup
  readonly placement: HouseAdPlacement
  readonly creative: HouseAdCreative
}

const has = <T extends string>(list: readonly T[], value: string): value is T => (list as readonly string[]).includes(value)

/** The utm_content of a box: `<page_group>-<placement>-<creative>`, from the closed sets only. */
export function houseAdContent(pageGroup: string, placement: string, creative: string): string | null {
  if (!has(HOUSE_AD_PAGE_GROUPS, pageGroup) || !has(HOUSE_AD_PLACEMENTS, placement) || !has(HOUSE_AD_CREATIVES, creative)) return null
  return `${pageGroup}-${placement}-${creative}`
}

/** The box's link: the destination with the four UTM tags set, or null for anything but https. */
export function houseAdHref(destination: string, campaign: string, content: string): string | null {
  if (!CAMPAIGN_PATTERN.test(campaign)) return null
  let url: URL
  try {
    url = new URL(destination)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  for (const [key, value] of Object.entries(HOUSE_AD_UTM)) url.searchParams.set(key, value)
  url.searchParams.set('utm_campaign', campaign)
  url.searchParams.set('utm_content', content)
  return url.href
}

/**
 * Whether the site's pages show boxes: the switch on, and a destination and campaign that make a
 * valid link. The one test the build and the boxes both read.
 */
export function houseAdOn({ enabled, destination, campaign }: HouseAdConfig): boolean {
  return enabled && !!destination && !!campaign && houseAdHref(destination, campaign, 'check') !== null
}

/**
 * Whether an auxclick on the box's link counts as a click: the middle button opens it in a new
 * tab, so it does; the right button opens a menu, so it does not. A plain click always counts.
 */
export const houseAdAuxClickCounts = (button: number): boolean => button === 1

/** The box for a page, or null when nothing renders: the boxes off (houseAdOn), or an unknown group or size. */
export function houseAdFor(
  config: HouseAdConfig,
  pageGroup: string | null,
  placement: HouseAdPlacement,
  creative: HouseAdCreative,
): HouseAd | null {
  const { destination, campaign } = config
  if (!houseAdOn(config) || !destination || !campaign || pageGroup === null || !has(HOUSE_AD_PAGE_GROUPS, pageGroup)) return null
  const content = houseAdContent(pageGroup, placement, creative)
  const href = content === null ? null : houseAdHref(destination, campaign, content)
  return href === null ? null : { href, pageGroup, placement, creative }
}

/**
 * A fetched box with our link in place of its own, which carries no UTM tag. A URL's href
 * holds no quote (the parser encodes it), so escaping the ampersands makes it safe in the attribute.
 * The link also says that it is an ad, for search engines: rel="sponsored".
 */
export function houseAdMarkup(box: string, href: string): string {
  return box.replace(/ href="[^"]*"/, () => ` href="${href.replaceAll('&', '&amp;')}" rel="sponsored"`)
}

/** The page group of a path, or null for a page that carries no box: the front page, the copied root files. */
export function pageGroupOf(pathname: string): HouseAdPageGroup | null {
  const path = pathname.replace(/\.html$/, '').replace(/\/index$/, '/').toLowerCase()
  if (path === '/guide/cli') return 'cli'
  if (path === '/guide/mcp') return 'mcp'
  if (/^\/guide\/./.test(path)) return 'guide'
  if (/^\/api(\/|$)/.test(path)) return 'api'
  if (/^\/examples\/./.test(path)) return 'examples'
  return null
}

/**
 * The preload of the boxes' font for a page that carries one, from the build's asset list, else
 * nothing. The boxes' font is `font-display: optional`, so that it never moves or repaints a box.
 * Found only through the stylesheet it always came too late, and every first visit read the box in Arial.
 */
export function houseAdFontPreload(config: HouseAdConfig, pathname: string, assets: readonly string[]): ['link', Record<string, string>][] {
  if (!houseAdOn(config) || pageGroupOf(pathname) === null) return []
  return assets
    .filter((asset) => /\/maker-font[^/]*\.woff2$/.test(asset))
    .map((href) => ['link', { rel: 'preload', href, as: 'font', type: 'font/woff2', crossorigin: '' }])
}
