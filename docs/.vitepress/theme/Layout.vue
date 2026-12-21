<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'
import HomeHero from '../components/HomeHero.vue'
import HomeToolGrid from '../components/HomeToolGrid.vue'
import HomeComputerCard from '../components/HomeComputerCard.vue'
import ToolboxEntry from '../components/ToolboxEntry.vue'
import HouseAd from '../components/HouseAd.vue'
import { houseAdOn } from '../tools/house-ad'
import { HOUSE_AD_CONFIG } from '../tools/house-ad-config'
import { STORE_URL } from '../tools/extension-live'

const { Layout } = DefaultTheme
// Switched off, the house ad's slots aren't passed to the theme at all, so every page's HTML stays
// what it was without them. On, each box still renders only on the docs' own pages.
const houseAd = houseAdOn(HOUSE_AD_CONFIG)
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
      v-if="houseAd"
      #aside-top
    >
      <HouseAd placement="ad_aside" />
    </template>
    <template
      v-if="houseAd"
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
