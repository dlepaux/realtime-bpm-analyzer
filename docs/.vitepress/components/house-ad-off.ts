// Stands in for HouseAd.vue and HouseAdSlot.vue while the house ad is switched off (config.ts aliases
// them), so the build never asks for the boxes, which it didn't fetch (tools/house-ad-files.ts). No page renders it: config.ts takes the tags out as well.
export default () => null
