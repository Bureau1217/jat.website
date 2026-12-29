<template>
  <div v-if="block.content.address" class="v-block-map g-block">
    <UiMap :address="block.content.address" class="v-block-map__map" />
  </div>
</template>

<script setup lang="ts">
import type { MapContent } from '~~/shared/types/blocks'
import type { KqlBlock } from '~~/shared/types/kql'

defineProps<{
  block: KqlBlock<MapContent>
}>()
</script>

<style lang="scss" scoped>
.v-block-map {
  container-type: inline-size;
}

// In the ¾ column, like the text of the Paragraph block and the Image /
// Vidéo blocks; full width (square) on a narrow column.
.v-block-map__map {
  @container (min-width: #{$breakpoint-mobile}) {
    width: calc(75% - var(--spacing-xl) * 0.75);
    margin-left: calc(25% + var(--spacing-xl) * 0.75);
  }
}
</style>
