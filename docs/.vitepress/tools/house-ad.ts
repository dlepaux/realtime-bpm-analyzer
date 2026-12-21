// The house ad: our own box, our own markup, and a plain link to a sister product. No third-party
// script, no cookie and no consent banner, so the library's privacy promise is untouched. Each box
// has a fixed size that the prerendered HTML already reserves, so it never moves the page (CLS 0).
//
// It ships switched off. It renders only when house-ad-config.ts turns it on and names a
// destination and the copy for the audience, so until then no page carries a box, a link or a
// line of it.
//
// Everything a report reads comes from the closed sets below, never from the address: the page's
// group, the box's place and its size. They make up both the link's utm_content and the events'
// params, so a sign-up and a click read against each other per placement.
// Pure and import-light so node --test runs it.

/** The groups of pages a box can sit on. The musician app's pages share the list. */
export const HOUSE_AD_PAGE_GROUPS = [
  'home',
  'tool-tap-tempo',
  'tool-metronome',
  'tool-bpm-to-ms',
  'tool-bpm-to-frames',
  'tool-strobe-light',
  'tool-video-bpm',
  'guide',
  'api',
  'examples',
  'cli',
  'mcp',
] as const
export type HouseAdPageGroup = (typeof HOUSE_AD_PAGE_GROUPS)[number]

/**
 * Where a box sits: the docs' aside under the page outline (from 1280px, where the theme shows
 * the aside), inline in the page's flow, and a rail in the right margin of a wide screen.
 */
export const HOUSE_AD_PLACEMENTS = ['ad_aside', 'ad_inline', 'ad_rail'] as const
export type HouseAdPlacement = (typeof HOUSE_AD_PLACEMENTS)[number]

/** The events a box sends. The website privacy page lists them only while the box is on. */
export const HOUSE_AD_EVENTS: readonly string[] = ['house_ad_view', 'house_ad_click']

/** The box sizes, width by height in CSS pixels. The creative is the size: one copy fits each. */
export const HOUSE_AD_CREATIVES = ['200x200', '300x250', '300x600', '300x100'] as const
export type HouseAdCreative = (typeof HOUSE_AD_CREATIVES)[number]

/** The tags every box's link carries. The campaign names the destination, so the config holds it. */
export const HOUSE_AD_UTM = { utm_source: 'realtime-bpm-analyzer.com', utm_medium: 'house_ad' } as const

/** A campaign's shape: lowercase words joined by underscores, never an address. */
export const CAMPAIGN_PATTERN = /^[a-z][a-z0-9_]{0,59}$/

/** Who a page speaks to, so each gets its own copy. The docs' pages are all the developers'. */
export type HouseAdAudience = 'developer' | 'musician'

export type HouseAdCopy = {
  /** A short line above the headline, such as who the product is from. Optional. */
  readonly label?: string
  readonly headline: string
  readonly line: string
  /** The call to action, the link's text. */
  readonly cta: string
}

export type HouseAdConfig = {
  /** The switch. Off, nothing renders, whatever else is set. */
  readonly enabled: boolean
  /** Where the box leads, https only, without UTM: the link adds its own. */
  readonly destination: string | null
  /** The link's utm_campaign. */
  readonly campaign: string | null
  readonly copy: { readonly [A in HouseAdAudience]?: HouseAdCopy | null }
}

export type HouseAd = {
  readonly href: string
  readonly copy: HouseAdCopy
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

/** Whether a box may show at all: the switch on, and a destination and a campaign set. */
export function houseAdOn(config: HouseAdConfig): boolean {
  return config.enabled && Boolean(config.destination) && Boolean(config.campaign)
}

/**
 * The box for a page, or null when nothing renders: the switch off, no destination, no copy for
 * the audience, an unknown group or size, or a destination that isn't https.
 */
export function houseAdFor(
  config: HouseAdConfig,
  audience: HouseAdAudience,
  pageGroup: string | null,
  placement: HouseAdPlacement,
  creative: HouseAdCreative,
): HouseAd | null {
  const { enabled, destination, campaign } = config
  if (!enabled || !destination || !campaign || pageGroup === null || !has(HOUSE_AD_PAGE_GROUPS, pageGroup)) return null
  const copy = config.copy[audience]
  if (!copy || !copy.headline || !copy.line || !copy.cta) return null
  const content = houseAdContent(pageGroup, placement, creative)
  const href = content === null ? null : houseAdHref(destination, campaign, content)
  return href === null ? null : { href, copy, pageGroup, placement, creative }
}

/**
 * The docs' page group of a path, or null for every other page: the guides, the CLI and MCP
 * guides, the API reference and the examples. The musician pages are the app's, never these.
 */
export function docsPageGroupOf(pathname: string): HouseAdPageGroup | null {
  const path = pathname.replace(/\.html$/, '').replace(/\/index$/, '/').toLowerCase()
  if (path === '/guide/cli') return 'cli'
  if (path === '/guide/mcp') return 'mcp'
  if (/^\/guide\/./.test(path)) return 'guide'
  if (/^\/api(\/|$)/.test(path)) return 'api'
  if (/^\/examples\/./.test(path)) return 'examples'
  return null
}
