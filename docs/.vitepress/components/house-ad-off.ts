// Stands in for HouseAd.vue while the house ad is switched off (config.ts aliases it), so the build
// never asks for the boxes, which it didn't fetch (tools/house-ad-files.ts). No page renders it:
// Layout.vue leaves the slots out as well.
export default () => null
