<template>
  <header
    class="v-ui-page-hero g-gutter-x g-flex g-flex--column g-flex--align-center g-flex--justify-center g-gap-3xl"
    :style="style"
  >
    <h1 class="v-ui-page-hero__title">{{ title }}</h1>
    <p v-if="signature" class="v-ui-page-hero__signature">{{ signature }}</p>
  </header>
</template>

<script setup lang="ts">
import type { KqlFillValue } from '~~/shared/types/kql'

/** Page banner: large title, optional italic signature, fill (page theme by default). */
const props = defineProps<{
  title: string
  signature?: string | null
  fillValue?: KqlFillValue | null
  /** « Couleur du titre du bandeau »: overrides the fill's text color. */
  textColor?: string | null
}>()

const style = computed(() => fillAndText(props.fillValue, props.textColor, { layer: 'gradient' }))
</script>

<style lang="scss" scoped>
// "Hero de page" of the mockup: the section's gradient unless the page picks one.
.v-ui-page-hero {
  // The first screen, under the navigation (and the Repères bar if any).
  min-height: calc(100svh - var(--navigation-menu-height) - var(--opening-offset, 0px));
  padding-block: var(--spacing-6xl);
  background: var(--theme-gradient);
  color: var(--theme-text);
  text-align: center;

  @container (max-width: #{$breakpoint-mobile}) {
    min-height: 360px;
  }
}

.v-ui-page-hero__title {
  font-size: 200px;
  line-height: 0.8;
  text-transform: uppercase;
  overflow-wrap: anywhere;

  @media (max-width: $breakpoint-mobile) {
    font-size: 64px;
  }
}

.v-ui-page-hero__signature {
  font-family: var(--font-accent);
  font-style: italic;
  font-size: 112px;
  line-height: 1.28;

  @media (max-width: $breakpoint-mobile) {
    font-size: 40px;
  }
}
</style>
