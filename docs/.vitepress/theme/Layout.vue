<script setup lang="ts">
import { computed } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { useRoute } from 'vitepress'
import HouseAd from '../components/HouseAd.vue'
import { houseAdOn, pageGroupOf } from '../tools/house-ad'
import { HOUSE_AD_CONFIG } from '../tools/house-ad-config'

const { Layout } = DefaultTheme
// Switched off, the house ad's slots aren't passed to the theme at all, so every page's HTML stays
// what it was without them. On, they go to the pages with a box only: another page would otherwise
// carry the slot's empty placeholder.
const houseAd = houseAdOn(HOUSE_AD_CONFIG)
const route = useRoute()
const houseAdHere = computed(() => houseAd && pageGroupOf(route.path) !== null)
</script>

<template>
  <Layout>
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
  </Layout>
</template>
