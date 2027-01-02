<script setup lang="ts">
// The docs' words about Tessarel, under a page's opening (tools/tessarel.ts): a panel in the site's blue, one
// paragraph with its one link. The key beside the words is an example of what Tessarel gives: only a picture,
// so a screen reader skips it.
import { onMounted, onUnmounted, ref } from 'vue'
import { useAnalytics } from '../composables/useAnalytics'
import { watchFirstSeen } from '../tools/first-seen'
import { tessarelLink, tessarelParams, type TessarelGroup } from '../tools/tessarel'

const props = defineProps<{ group: TessarelGroup }>()
const { track } = useAnalytics()

const note = ref<HTMLElement | null>(null)
let stop = () => {}
// Each page mounts its own, so this counts once per page view.
onMounted(() => {
  if (note.value) stop = watchFirstSeen(note.value, () => track('bpm_tessarel_seen', tessarelParams(props.group)))
})
onUnmounted(() => stop())

const clicked = () => track('bpm_tessarel_clicked', tessarelParams(props.group))
</script>

<template>
  <!-- The middle button opens the link too, and is no click to the browser. -->
  <p
    ref="note"
    class="tessarel-note"
  >
    <span
      class="key"
      aria-hidden="true"
    >F♯ minor</span>
    <span class="words">Building a music app? Show the musical key of each track. <small>Tessarel is our key detection SDK.</small></span>{{ ' ' }}<a
      :href="tessarelLink(group)"
      target="_blank"
      rel="noopener"
      @click="clicked"
      @auxclick.middle="clicked"
    >See Tessarel</a>
  </p>
</template>

<style scoped>
/* The panel's colours, all of them: everything below takes its own from these four. White on either blue is
   5:1 or more. */
.tessarel-note {
  --note-bg: var(--vp-c-brand-1);
  --note-text: var(--vp-c-white);
  --note-button-bg: var(--vp-c-white);
  --note-button-text: var(--vp-c-brand-1);
}

/* The dark theme's first brand colour is a pale one, made for text. */
.dark .tessarel-note {
  --note-bg: var(--vp-c-brand-3);
  --note-button-text: var(--vp-c-brand-3);
}

/* On a phone, the sentence over the key and the button, which takes a row of its own where large text leaves no room
   for both. A wider gap would part them at the usual size on a 320px screen. */
.tessarel-note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 16px;
  background: var(--note-bg);
  color: var(--note-text);
}

.key {
  font-size: 1.375rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.2;
  white-space: nowrap;
}

.words {
  flex: 0 0 100%;
  order: -1;
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.3;
  text-wrap: balance;
}

.words small {
  display: none;
}

.tessarel-note a {
  display: inline-flex;
  align-items: center;
  min-height: 2.5rem;
  padding: 0.25rem 1.25rem;
  border-radius: 999px;
  background: var(--note-button-bg);
  color: var(--note-button-text);
  font-size: 1rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
}

.tessarel-note a:hover {
  box-shadow: 0 0 0 0.25rem color-mix(in srgb, var(--note-button-bg) 40%, transparent);
  color: var(--note-button-text);
}

.tessarel-note a:focus-visible {
  outline: 2px solid var(--note-text);
  outline-offset: 2px;
}

/* With more room, one row: the key, the words, the button. */
@media (min-width: 640px) {
  .tessarel-note {
    display: grid;
    grid-template-columns: auto 1fr auto;
    column-gap: 1.25rem;
    min-height: 5.1875rem;
    margin: 1.5rem 0;
    padding: 0.75rem 1.25rem;
  }

  .words {
    order: 0;
    font-size: 1rem;
    line-height: 1.25;
  }

  .words small {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.35;
  }

  .tessarel-note a {
    min-height: 2.75rem;
  }
}
</style>
