// The house ad: our own box, our own markup, and a plain link to a sister product. No third-party
// script, no cookie and no consent banner, so the library's privacy promise is untouched. Each box
// has a fixed size that the prerendered HTML already reserves, so it never moves the page (CLS 0).
//
// It ships switched off. It renders only when house-ad-config.ts turns it on and every part of it
// is valid: an https destination, a campaign and the copy for the audience, each line within its
// limit. Until then no page carries a box, a link or a line of it.
//
// Everything a report reads comes from the closed sets below, never from the address: the page's
// group, the box's place and its size. They make up both the link's utm_content and the events'
// params, so a sign-up and a click read against each other per placement.
// Pure and import-light so node --test runs it.

/**
 * The groups of pages a box can sit on. The docs' pages are the last five; the first seven are the
 * musician app's, whose own copy of this module sends the same events, so the catalogue lists the
 * values of both hosts.
 */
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
 * Where a box sits: the top of the docs' aside (from 1280px, where the theme shows the aside),
 * inline in the page's flow, and the musician app's rail in the right margin of a wide screen.
 */
export const HOUSE_AD_PLACEMENTS = ['ad_aside', 'ad_inline', 'ad_rail'] as const
export type HouseAdPlacement = (typeof HOUSE_AD_PLACEMENTS)[number]

/** The events a box sends. The website privacy page lists them only while the box is on. */
export const HOUSE_AD_EVENTS = ['house_ad_view', 'house_ad_click'] as const

/** Whether an event is the house ad's own. */
export const isHouseAdEvent = (name: string): boolean => (HOUSE_AD_EVENTS as readonly string[]).includes(name)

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
  /** A short line above the headline that says who the box is from: every box shows one. */
  readonly label: string
  readonly headline: string
  readonly line: string
  /** The call to action, the link's text. */
  readonly cta: string
}

/**
 * The longest each line of copy may be, in characters, so that it fits the 200×200 box (one line
 * of label, two of headline, three of text and one of call to action) and the musician app's
 * phone box, whose headline has one line. The box clamps them too, so the call to action always
 * shows.
 */
export const HOUSE_AD_COPY_LIMITS: { readonly [K in keyof HouseAdCopy]: number } = { label: 24, headline: 30, line: 64, cta: 18 }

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

/** Whether every line of the copy is there and within its limit. */
export function houseAdCopyOk(copy: HouseAdCopy | null | undefined): copy is HouseAdCopy {
  if (!copy) return false
  return (Object.keys(HOUSE_AD_COPY_LIMITS) as (keyof HouseAdCopy)[]).every(
    (key) => copy[key].trim() !== '' && copy[key].length <= HOUSE_AD_COPY_LIMITS[key],
  )
}

/**
 * Whether the audience's pages show boxes: the switch on and every part of the config valid. The
 * one test both the boxes and the privacy page's event list read, so the page never lists events
 * that a broken config would leave unsent.
 */
export function houseAdOn(config: HouseAdConfig, audience: HouseAdAudience): boolean {
  const { enabled, destination, campaign } = config
  return enabled && !!destination && !!campaign && houseAdHref(destination, campaign, 'check') !== null && houseAdCopyOk(config.copy[audience])
}

/**
 * Whether an auxclick on the box's link counts as a click: the middle button opens it in a new
 * tab, so it does; the right button opens a menu, so it does not. A plain click always counts.
 */
export const houseAdAuxClickCounts = (button: number): boolean => button === 1

/**
 * The box for a page, or null when nothing renders: the audience's boxes off (houseAdOn), or an
 * unknown group or size.
 */
export function houseAdFor(
  config: HouseAdConfig,
  audience: HouseAdAudience,
  pageGroup: string | null,
  placement: HouseAdPlacement,
  creative: HouseAdCreative,
): HouseAd | null {
  const { destination, campaign } = config
  const copy = config.copy[audience]
  if (!houseAdOn(config, audience) || !destination || !campaign || !copy || pageGroup === null || !has(HOUSE_AD_PAGE_GROUPS, pageGroup)) return null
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
