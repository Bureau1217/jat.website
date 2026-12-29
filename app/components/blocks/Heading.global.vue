<template>
  <UiTitle
    v-if="block.content.text"
    :text="block.content.text"
    :variant="block.content.display === 'banner' ? 'banner' : 'bar'"
    :anchor="block.id"
    :fill="block.content.fill"
    :fill-reverse="block.content.fill_reverse"
    :text-color="block.content.text_color"
  />
</template>

<script setup lang="ts">
import type { HeadingContent } from '~~/shared/types/blocks'
import type { KqlBlock } from '~~/shared/types/kql'

// « Titre » block (h2): in a bar (« Bandeau ») or filling the screen
// (« Pleine page »). Titre blocks saved before the choice existed: bar.
defineProps<{
  block: KqlBlock<HeadingContent>
}>()
</script>
