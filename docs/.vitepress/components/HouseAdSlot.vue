<script setup lang="ts">
// A place for the house ad's wide box on the home and the tool pages: box A of the test between two
// sections (`ad_section`), box B right under the tool (`ad_tool`). Every page holds both, and each page
// load shows one (tools/house-ad-pick.ts). It is always in the page's flow: never fixed, never sticky.
import HouseAd from './HouseAd.vue'
import type { MusicianPlacement } from '../tools/house-ad'

defineProps<{ at: MusicianPlacement }>()
</script>

<template>
  <!-- data-nosnippet: the box's words are an ad's, so they never stand in for the page's in a search result. -->
  <div
    class="house-ad-slot"
    :class="`house-ad-slot--${at}`"
    data-nosnippet
  >
    <HouseAd :placement="at" />
  </div>
</template>

<style>
/* The box fills the slot and picks its layout by the slot's width, so the slot must have a real one: in a
   flex or shrink-to-fit parent the box would be 0px wide. On the tool pages it is the column's, which is
   the tool card's too. */
.vp-doc .house-ad-slot {
  margin: 2.5rem 0;
}

/* The home: the slot is a .home-wrap of its own, with the gap its neighbours leave below them. */
.home-wrap.house-ad-slot {
  margin-bottom: 48px;
}

/* The A/B test: box A shows, unless the page load drew B. */
.house-ad-slot--ad_tool,
.house-ad-b .house-ad-slot--ad_section {
  display: none;
}

.house-ad-b .house-ad-slot--ad_tool {
  display: block;
}
</style>
