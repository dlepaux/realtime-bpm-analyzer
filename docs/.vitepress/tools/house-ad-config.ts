// The house ad's switch, destination and campaign (tools/house-ad.ts). No page shows a box unless all
// three are set here.
import type { HouseAdConfig } from './house-ad.ts'
import type { HouseAdBoxes } from './house-ad-files.ts'

export const HOUSE_AD_CONFIG: HouseAdConfig = {
  enabled: true,
  destination: 'https://tessarel.io/',
  campaign: 'tessarel_waitlist',
}

/**
 * The released version of the boxes a build fetches (tools/house-ad-files.ts). A released version never
 * changes: new boxes are a new address and a new checksum, that of its sha256sums.txt.
 */
export const HOUSE_AD_BOXES: HouseAdBoxes | null = {
  address: 'https://tessarel.io/ads/v1/',
  sha256: 'a8c6b04826c9cd007eefd9b03ac1fbdec0055b40e4ae42d83aa07143e41d948a',
}
