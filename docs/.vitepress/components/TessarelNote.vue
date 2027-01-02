<script setup lang="ts">
// The docs' words about Tessarel, under a page's opening (tools/tessarel.ts): a line on a phone, a slim panel
// where there is room. Both are this one paragraph with its one link, so it is counted and read out once:
// the styles show the words of each width.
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
    <span class="words">Building a music app?<span class="in-panel"> Show the musical key of each track. <small>Tessarel is our key detection SDK.</small></span></span>{{ ' ' }}<a
      :href="tessarelLink(group)"
      target="_blank"
      rel="noopener"
      @click="clicked"
      @auxclick.middle="clicked"
    >See Tessarel<span class="in-line">, our key detection</span></a>
  </p>
</template>

<style scoped>
.tessarel-note {
  color: var(--vp-c-text-2);
  /* One line on a 390 px phone. */
  font-size: 0.8125rem;
  line-height: 1.5;
}

.in-panel {
  display: none;
}

@media (min-width: 640px) {
  .tessarel-note {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    margin: 1.5rem 0;
    padding: 0.875rem 1.25rem;
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
  }

  .in-line {
    display: none;
  }

  .in-panel {
    display: inline;
  }

  .words {
    flex: 1;
    min-width: 0;
    color: var(--vp-c-text-1);
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .words small {
    display: block;
    color: var(--vp-c-text-2);
    font-size: 0.875rem;
    font-weight: 400;
  }

  .tessarel-note a {
    flex: none;
    padding: 0.5rem 1rem;
    border: 1px solid var(--vp-c-divider);
    border-radius: 999px;
    color: var(--vp-c-text-1);
    font-size: 0.875rem;
    font-weight: 600;
    text-decoration: none;
  }

  .tessarel-note a:hover {
    border-color: var(--vp-c-brand-1);
  }
}
</style>
