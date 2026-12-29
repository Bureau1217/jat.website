<template>
  <figure v-if="embedUrl" class="v-block-video g-block g-flex g-flex--column g-gap-s">
    <iframe
      :src="embedUrl"
      :title="block.content.caption || t('Vidéo')"
      class="v-block-video__player"
      loading="lazy"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen
    />
    <figcaption v-if="block.content.caption" class="v-block-video__caption">
      {{ block.content.caption }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import type { VideoContent } from '~~/shared/types/blocks'
import type { KqlBlock } from '~~/shared/types/kql'

/**
 * YouTube / Vimeo player, 16:9, in the ¾ column like the Image block.
 * Not rendered when the address isn't a single video (a channel, a playlist…).
 */
const props = defineProps<{
  block: KqlBlock<VideoContent>
}>()

const embedUrl = computed(() => props.block.content.url ? videoEmbedUrl(props.block.content.url) : null)
</script>

<style lang="scss" scoped>
.v-block-video {
  margin: 0;
  container-type: inline-size;
}

.v-block-video__player {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
}

// Same ¼ / ¾ grid as the Paragraph and Image blocks.
.v-block-video__player,
.v-block-video__caption {
  @container (min-width: #{$breakpoint-mobile}) {
    width: calc(75% - var(--spacing-xl) * 0.75);
    margin-left: calc(25% + var(--spacing-xl) * 0.75);
  }
}

.v-block-video__caption {
  font-size: 14px;
}
</style>
