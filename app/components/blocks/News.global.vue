<template>
  <UiAgenda :show-past="showPast" :style="barFill" />
</template>

<script setup lang="ts">
import type { NewsContent } from '~~/shared/types/blocks'
import type { KqlBlock } from '~~/shared/types/kql'

/** Agenda section: "Afficher les événements passés" and the fill of its bars. */
const props = defineProps<{
  block: KqlBlock<NewsContent>
}>()

// Blocks saved before the toggle existed have no value: shown, as its default.
const showPast = computed(() => {
  const value = props.block.content.show_past
  return value === undefined || value === '' || isKirbyTrue(value)
})

// « Fond des barres »: the --bar-* variables the bars read (UiDisclosure).
const barFill = computed(() => fillVariables('bar', resolveFill(props.block.content.bar_fill, props.block.content.bar_fill_reverse, null, { layer: 'bar-gradient' })))
</script>
