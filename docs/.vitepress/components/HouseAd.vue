<script setup lang="ts">
// The house ad (tools/house-ad.ts): a fixed box at the top of the aside from 1280px, where the
// theme shows the aside, and another in the page's flow below that width. It is in the prerendered HTML at its final size, so nothing moves when the page hydrates. The aside box
// sits above the outline, not below it or in the theme's ad slot: the outline fills in only after
// hydration, and a box anywhere under it was measured being pushed down (a layout shift of up to
// 0.033 on a long outline in a short window). The view event fires once per box per page view,
// when the box is first half on screen; the click event on each click, the middle button's
// included. Both carry the box's closed-set names, never the address. The box is the
// product's own markup, which the build fetched and checked (tools/house-ad-files.ts), with only its link
// rewritten and marked as an ad's. Its classes and the files served for it have
// neutral names (scripts/house-ad-output.ts holds them to it).
import { computed, onUnmounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { useAnalytics } from '../composables/useAnalytics'
import { houseAdAuxClickCounts, houseAdFor, houseAdMarkup, pageGroupOf, type HouseAdPlacement } from '../tools/house-ad'
import { HOUSE_AD_CONFIG } from '../tools/house-ad-config'
import { watchFirstSeen } from '../tools/first-seen'
import box200x200 from '../assets/house-ad/200x200.html?raw'
import box300x250 from '../assets/house-ad/300x250.html?raw'
import '../assets/house-ad/house-ad.css'

const props = defineProps<{ placement: HouseAdPlacement }>()
const BOX = {
  ad_aside: { creative: '200x200', place: 'is-aside', markup: box200x200 },
  ad_inline: { creative: '300x250', place: 'is-inline', markup: box300x250 },
} as const

const route = useRoute()
const { page } = useData()
const { track } = useAnalytics()
const ad = computed(() =>
  page.value.isNotFound
    ? null
    : houseAdFor(HOUSE_AD_CONFIG, pageGroupOf(route.path), props.placement, BOX[props.placement].creative),
)
const params = computed(() =>
  ad.value ? { placement: ad.value.placement, page_group: ad.value.pageGroup, creative: ad.value.creative } : null,
)

const box = ref<HTMLElement | null>(null)
let stop = () => {}
// A new page view re-arms the watch: the theme keeps the aside mounted across in-site navigation.
watch([box, () => route.path], ([element]) => {
  stop()
  stop = element && params.value
    ? watchFirstSeen(element, () => { if (params.value) track('house_ad_view', params.value) })
    : () => {}
}, { flush: 'post' })
onUnmounted(() => stop())
</script>

<template>
  <!-- The link fills the box, so a click that reaches the box is a click on the link. -->
  <!-- eslint-disable vue/no-v-html -- a file pinned by checksum at build time, never a visitor's or a server's text -->
  <aside
    v-if="ad"
    ref="box"
    class="maker-box"
    :class="[`is-${ad.creative}`, BOX[placement].place]"
    aria-label="From the maker of this site"
    @click="params && track('house_ad_click', params)"
    @auxclick="(event: MouseEvent) => houseAdAuxClickCounts(event.button) && params && track('house_ad_click', params)"
    v-html="houseAdMarkup(BOX[placement].markup, ad.href)"
  ></aside>
  <!-- eslint-enable vue/no-v-html -->
</template>

<style scoped>
/* Where the boxes sit; their own look is the fetched stylesheet. The size is held here too, so the
   space never depends on what is in the box. scripts/house-ad.test.ts holds each creative's width
   and height to its name. */
.maker-box.is-200x200 {
  width: 200px;
  height: 200px;
}

.maker-box.is-300x250 {
  width: 300px;
  height: 250px;
}

.maker-box.is-aside {
  margin-bottom: 24px;
}

.maker-box.is-inline {
  /* On a phone under 348px the text column is narrower than the box, whose drawing has one fixed width.
     It then reaches equally into both page margins, instead of past the screen's edge. */
  margin: 32px min(0px, calc((100% - 300px) / 2));
}

/* The aside's box takes over where the theme shows the aside. */
@media (min-width: 1280px) {
  .maker-box.is-inline {
    display: none;
  }
}
</style>
