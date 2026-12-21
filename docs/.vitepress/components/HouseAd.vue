<script setup lang="ts">
// The house ad on the docs' pages (tools/house-ad.ts): a fixed box at the top of the aside from
// 1280px, where the theme shows the aside, and the same in the page's flow below that width. It is
// in the prerendered HTML at its final size, so nothing moves when the page hydrates. The aside box
// sits above the outline, not below it or in the theme's ad slot: the outline fills in only after
// hydration, and a box anywhere under it was measured being pushed down (a layout shift of up to
// 0.033 on a long outline in a short window). The view event fires once per box per page view,
// when the box is first half on screen; the click event on each click, the middle button's
// included. Both carry the box's closed-set names, never the address.
import { computed, onUnmounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { useAnalytics } from '../composables/useAnalytics'
import { docsPageGroupOf, houseAdAuxClickCounts, houseAdFor, type HouseAdCreative, type HouseAdPlacement } from '../tools/house-ad'
import { HOUSE_AD_CONFIG } from '../tools/house-ad-config'
import { watchToolSeen } from '../tools/tool-seen'

const props = defineProps<{ placement: Extract<HouseAdPlacement, 'ad_aside' | 'ad_inline'> }>()
const CREATIVE: Record<typeof props.placement, HouseAdCreative> = { ad_aside: '200x200', ad_inline: '300x250' }

const route = useRoute()
const { page } = useData()
const { track } = useAnalytics()
const ad = computed(() =>
  page.value.isNotFound
    ? null
    : houseAdFor(HOUSE_AD_CONFIG, 'developer', docsPageGroupOf(route.path), props.placement, CREATIVE[props.placement]),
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
    ? watchToolSeen(element, () => { if (params.value) track('house_ad_view', params.value) })
    : () => {}
}, { flush: 'post' })
onUnmounted(() => stop())
</script>

<template>
  <aside
    v-if="ad"
    ref="box"
    class="house-ad"
    :class="[`is-${ad.creative}`, `is-${ad.placement}`]"
    aria-label="From the maker of this site"
  >
    <a
      class="house-ad-link"
      :href="ad.href"
      @click="params && track('house_ad_click', params)"
      @auxclick="(event: MouseEvent) => houseAdAuxClickCounts(event.button) && params && track('house_ad_click', params)"
    >
      <span class="house-ad-label">{{ ad.copy.label }}</span>
      <strong class="house-ad-headline">{{ ad.copy.headline }}</strong>
      <span class="house-ad-line">{{ ad.copy.line }}</span>
      <span class="house-ad-cta">{{ ad.copy.cta }}</span>
    </a>
  </aside>
</template>

<style scoped>
/* Fixed boxes: the size never depends on the copy, so the space is held before anything loads.
   scripts/house-ad.test.ts holds each creative's width and height to its name. */
.house-ad {
  box-sizing: border-box;
  overflow: hidden;
  contain: strict;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.house-ad.is-200x200 {
  width: 200px;
  height: 200px;
}

.house-ad.is-300x250 {
  width: 300px;
  max-width: 100%;
  height: 250px;
}

.house-ad.is-ad_aside {
  margin-bottom: 24px;
}

.house-ad.is-ad_inline {
  margin: 32px 0 0;
}

/* The aside's box takes over where the theme shows the aside. */
@media (min-width: 1280px) {
  .house-ad.is-ad_inline {
    display: none;
  }
}

.house-ad-link {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  padding: 16px;
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.house-ad-link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}

/* The copy's limits (HOUSE_AD_COPY_LIMITS) fit the box at the default text size: in the 200×200
   box's 166px, a label line, two of headline, three of text and the call to action's take about
   158px with the gaps. The label and the call to action keep to one line and the others clamp, so
   a longer line or a larger text size cuts with an ellipsis and never pushes the call to action
   out. */
.house-ad-label {
  flex-shrink: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--vp-c-text-2);
  font-size: 0.75rem;
  line-height: 1.3;
}

.house-ad-headline,
.house-ad-line {
  display: -webkit-box;
  min-height: 0;
  overflow: hidden;
  -webkit-box-orient: vertical;
}

.house-ad-headline {
  flex-shrink: 0;
  -webkit-line-clamp: 2;
  font-size: 1rem;
  line-height: 1.3;
}

.house-ad-line {
  flex-shrink: 1;
  -webkit-line-clamp: 3;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.4;
}

.house-ad-cta {
  flex-shrink: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  margin-top: auto;
  line-height: 1.3;
  color: var(--vp-c-brand-1);
  font-weight: 600;
  font-size: 0.875rem;
}
</style>
