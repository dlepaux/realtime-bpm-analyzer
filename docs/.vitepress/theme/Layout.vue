<script setup lang="ts">
import { computed } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { useRoute } from 'vitepress'
import HomeHero from '../components/HomeHero.vue'
import HomeToolGrid from '../components/HomeToolGrid.vue'
import HomeComputerCard from '../components/HomeComputerCard.vue'
import ToolboxEntry from '../components/ToolboxEntry.vue'
import HouseAd from '../components/HouseAd.vue'
import { docsPageGroupOf, houseAdOn } from '../tools/house-ad'
import { HOUSE_AD_CONFIG } from '../tools/house-ad-config'
import { STORE_URL } from '../tools/extension-live'

const { Layout } = DefaultTheme
// Switched off, the house ad's slots aren't passed to the theme at all, so every page's HTML stays
// what it was without them. On, they go to the docs' own pages only: a musician page that kept the
// doc footer would otherwise carry the slot's empty placeholder.
const houseAd = houseAdOn(HOUSE_AD_CONFIG, 'developer')
const route = useRoute()
const houseAdHere = computed(() => houseAd && docsPageGroupOf(route.path) !== null)
// `ext-home` styles nothing now: scripts/extension-switch.ts reads it as the marker that the built
// home has the extension's layout.
</script>

<template>
  <Layout :class="{ 'ext-home': STORE_URL }">
    <!-- The home's hero is ours, not VitePress's (see HomeHero.vue). These slots render on
         the home layout only. -->
    <!-- The way into the musician app. Each renders only on the home and the tool
         pages; the bar's shows from tablet width up, the menu's only on phones. -->
    <template #nav-bar-content-after>
      <ToolboxEntry placement="app_nav" />
    </template>
    <template #nav-screen-content-before>
      <ToolboxEntry placement="app_menu" />
    </template>
    <template #home-hero-before>
      <HomeHero />
    </template>
    <template
      v-if="houseAdHere"
      #aside-top
    >
      <HouseAd placement="ad_aside" />
    </template>
    <template
      v-if="houseAdHere"
      #doc-footer-before
    >
      <HouseAd placement="ad_inline" />
    </template>
    <template #home-features-before>
      <HomeToolGrid />
      <HomeComputerCard v-if="STORE_URL" />
    </template>
  </Layout>
</template>
