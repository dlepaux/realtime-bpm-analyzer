// The house ad's switch, destination and copy (tools/house-ad.ts). Off and empty: no page shows a
// box until all three are set here. The copy and the destination come from the product's own
// team; the switch flips only with the go to promote it.
import type { HouseAdConfig } from './house-ad.ts'

export const HOUSE_AD_CONFIG: HouseAdConfig = {
  enabled: false,
  destination: null,
  campaign: null,
  copy: { developer: null },
}
