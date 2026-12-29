<template>
  <div class="v-ui-gallery">
    <figure v-for="image in images" :key="image.uuid" class="v-ui-gallery__item">
      <UiImage :file="image" cover sizes="(max-width: 900px) 100vw, 50vw" />
    </figure>
  </div>
</template>

<script setup lang="ts">
import type { KqlFile } from '~~/shared/types/kql'

/**
 * Photos one under the other — the narrow "Galerie photos" box (Accordion
 * "3 colonnes", event and article pages). Wide rows use UiCarousel.
 */
defineProps<{
  images: KqlFile[]
}>()
</script>

<style lang="scss" scoped>
.v-ui-gallery {
  display: grid;
  gap: var(--spacing-m);
}

.v-ui-gallery__item {
  margin: 0;
  // Square corners, as every photo of the mockup.
  aspect-ratio: 4 / 3;
  overflow: hidden;
}
</style>
