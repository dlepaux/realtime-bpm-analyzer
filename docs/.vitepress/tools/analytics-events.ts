// Every analytics event the docs send and every param they may carry. This file is the contract:
// track() is typed from it and drops or marks anything it doesn't declare, and the tests check its
// names against GA4's rules and every call site against it. A new event or param starts here, and
// the website privacy page (TOOLS_URL in site-url.ts) must describe it before it ships.
//
// The BPM tools' website sends the same names to the same GA4 property, so the reports of the two
// add up. Every param is an enum on purpose: no text a visitor or a browser wrote can leave.
//
// Pure data: it imports other pure tool modules for their value lists, never Vue, so node --test
// reads it as it is.

import { HOUSE_AD_CREATIVES, HOUSE_AD_PAGE_GROUPS, HOUSE_AD_PLACEMENTS } from './house-ad.ts'

/** Sent in place of a value the catalogue doesn't list, so the drift shows in reports. */
export const INVALID = 'invalid'

/** Each param with the only values it may take. */
export const PARAMS = {
  /** The GitHub star button's layout. */
  variant: ['inline', 'block'],
  /** Where on the page the button or the box sits. */
  placement: ['getting_started_end', ...HOUSE_AD_PLACEMENTS],
  /** The group of pages a box sits on, by name, such as the guides: never the address. */
  page_group: HOUSE_AD_PAGE_GROUPS,
  /** The box's format, which is also its copy's: one creative per format. */
  creative: HOUSE_AD_CREATIVES,
} as const satisfies Record<string, readonly string[]>

export type ParamName = keyof typeof PARAMS

/** Each event with the params it carries, all of them on every send. */
export const EVENTS = {
  /** Each click on the GitHub star button. */
  github_star_clicked: ['variant', 'placement'],
  /** At most once per box per page view, the first time it is at least half on screen. */
  house_ad_view: ['placement', 'page_group', 'creative'],
  /** Each click on a box. */
  house_ad_click: ['placement', 'page_group', 'creative'],
} as const satisfies Record<string, readonly ParamName[]>

export type EventName = keyof typeof EVENTS

/** The params an event takes, from the catalogue: each one must be there, nothing else may. */
export type EventParamsOf<E extends EventName> = {
  [K in (typeof EVENTS)[E][number]]: (typeof PARAMS)[K][number]
}
