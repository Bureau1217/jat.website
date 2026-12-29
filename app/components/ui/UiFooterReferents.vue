<template>
  <ul class="v-ui-footer-referents">
    <li v-for="referent in referents" :key="referent.name">
      <a v-if="referent.contact" :href="referent.contact">{{ referent.name }}</a>
      <template v-else>{{ referent.name }}</template>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { KqlReferent } from '~~/shared/types/kql'

/** Referents (VHSS, handicap) listed in the footer, in italic as in the mockup. */
defineProps<{
  referents: KqlReferent[]
}>()
</script>

<style lang="scss" scoped>
// Names in Gaya italic, as in the mockup (like the credits).
.v-ui-footer-referents {
  font-family: var(--font-accent);
  font-style: italic;
}
</style>
