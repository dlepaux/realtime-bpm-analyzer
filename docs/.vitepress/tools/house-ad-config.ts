// The house ad's switch, destination and campaign (tools/house-ad.ts). Off and empty: no page shows a
// box until all three are set here. The switch flips only with the go to promote it.
import type { HouseAdConfig } from './house-ad.ts'
import type { HouseAdBoxes } from './house-ad-files.ts'

export const HOUSE_AD_CONFIG: HouseAdConfig = {
  enabled: false,
  destination: null,
  campaign: null,
}

/** The released version of the boxes a build fetches (tools/house-ad-files.ts), set with the switch. */
export const HOUSE_AD_BOXES: HouseAdBoxes | null = null
