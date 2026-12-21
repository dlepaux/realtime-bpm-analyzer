<script setup lang="ts">
// The website privacy page's list of analytics events, printed from the catalogue that track()
// is typed from, so the page can't describe an event the site doesn't send, or miss one.
import { listedEvents } from '../tools/analytics-events'
import { houseAdOn } from '../tools/house-ad'
import { HOUSE_AD_CONFIG } from '../tools/house-ad-config'

const events = listedEvents(houseAdOn(HOUSE_AD_CONFIG, 'developer'))
</script>

<template>
  <ul class="analytics-events">
    <li
      v-for="event in events"
      :key="event.name"
    >
      {{ event.privacy }} <code>{{ event.name }}</code>
    </li>
  </ul>
</template>
