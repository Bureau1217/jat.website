<template>
  <figure
    v-if="images.length"
    class="v-block-image g-flex g-flex--column g-gap-s"
    :class="isCover ? 'v-block-image--cover' : 'g-block'"
  >
    <div class="v-block-image__media">
      <UiCarousel v-if="images.length > 1" :images="images" :variant="isCover ? 'cover' : 'row'" :label="block.content.caption || t('Photos')" />
      <UiImage v-else :file="images[0]!" :cover="isCover" class="v-block-image__single" />
    </div>
    <figcaption v-if="block.content.caption" class="v-block-image__caption" :class="{ 'g-gutter-x': isCover }">
      {{ block.content.caption }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import type { ImageContent } from '~~/shared/types/blocks'
import type { KqlBlock, KqlFile } from '~~/shared/types/kql'

/**
 * "Couverture" on: full width — one photo, or a carousel with dots.
 * Off: in the ¾ column — one photo, or a row carousel with arrows (Locaux).
 */
const props = defineProps<{
  block: KqlBlock<ImageContent>
  files?: KqlFile[]
}>()

const images = computed(() => resolveKqlFiles(props.block.content.images, props.files))
const isCover = computed(() => isKirbyTrue(props.block.content.is_cover))
</script>

<style lang="scss" scoped>
.v-block-image {
  margin: 0;
  container-type: inline-size;
}

.v-block-image--cover {
  padding-block: var(--block-spacing);
}

// Right under a title (Titre block or a section's name, UiTitle.vue), the
// visual sticks to it (home: « L’École », « Formations »…). Whole selector
// in :global(): `:global(.a) .b` compiles to `.a`.
:global(.v-ui-title + .v-block-image--cover),
:global(.v-ui-title + .v-blocks > .v-block-image--cover:first-child),
:global(.v-block-accordion__top > .v-blocks > .v-block-image--cover:first-child) {
  padding-top: 0;
}

// Followed by a colored band (home accroche), the two touch.
:global(.v-block-image--cover:has(+ .v-block-quote--filled)) {
  padding-bottom: 0;
}

// Opening a page (home carousel, Actualités), it sits right under the
// navigation, fills the rest of the first screen (its bottom edge falls on
// the fold) and the next block starts right under it.
:global(.v-page-default > .v-blocks > .v-block-image--cover:first-child) {
  --opening-height: calc(100svh - var(--navigation-menu-height) - var(--opening-offset, 0px));

  padding-block: 0;
}

:global(.v-page-default > .v-blocks > .v-block-image--cover:first-child .v-ui-carousel__slide),
:global(.v-page-default > .v-blocks > .v-block-image--cover:first-child .v-block-image__single) {
  aspect-ratio: auto;
  height: var(--opening-height);
}

// Full-width visual alone (not a carousel): on a phone, the same square
// crop as the cover carousel (UiCarousel), around the Panel's focal point.
.v-block-image--cover .v-block-image__single {
  @container (max-width: #{$breakpoint-mobile}) {
    aspect-ratio: 1;
  }
}

// Same ¼ / ¾ grid as the Paragraph block.
.v-block-image:not(.v-block-image--cover) .v-block-image__media,
.v-block-image:not(.v-block-image--cover) .v-block-image__caption {
  @container (min-width: #{$breakpoint-mobile}) {
    margin-left: calc(25% + var(--spacing-xl) * 0.75);
  }
}

.v-block-image__caption {
  font-size: 14px;
}
</style>
