<template>
  <section :id="sectionAnchorId(block)" class="v-block-section" :class="{ 'v-block-section--school': isSchool }" :style="barVariables">
    <UiTitle
      v-if="titleDisplay !== 'none'"
      :text="heading"
      :variant="titleDisplay"
      :fill="titleDisplay === 'banner' ? block.content.fill : null"
      :fill-reverse="titleDisplay === 'banner' ? block.content.fill_reverse : null"
    />
    <Blocks :blocks="body" :files="files" :pages="pages" />
  </section>
</template>

<script setup lang="ts">
import type { SectionContent, SectionTitleDisplay } from '~~/shared/types/blocks'
import type { KqlBlock, KqlFile, KqlPageRefs } from '~~/shared/types/kql'

const props = defineProps<{
  block: KqlBlock<SectionContent>
  files?: KqlFile[]
  pages?: KqlPageRefs
}>()

const heading = computed(() => props.block.content.heading?.trim() ?? '')

const blocks = computed(() => parseKqlBlocks(props.block.content.body))

// The old way of titling a section: a Titre block repeating its name.
const leadsWithName = computed(() => {
  const first = blocks.value[0]
  return first?.type === 'heading' && String(first.content.text ?? '').trim() === heading.value
})

// « Affichage du nom ». Sections saved before the field keep their look:
// the banner toggle, else a bar if a Titre block repeated the name.
const titleDisplay = computed<SectionTitleDisplay>(() => {
  if (heading.value === '') return 'none'
  const chosen = props.block.content.title_display
  if (chosen) return chosen
  if (isKirbyTrue(props.block.content.show_hero)) return 'banner'
  return leadsWithName.value ? 'bar' : 'none'
})

// A leftover Titre block repeating the name would show it twice.
const body = computed(() => titleDisplay.value !== 'none' && leadsWithName.value ? blocks.value.slice(1) : blocks.value)

// A section in L'École's colors on another page (home: « L'École »,
// « Infos pratiques ») takes its red running text too, as on the École page.
// Jat.cms sections have no theme field: the bar fill tells.
const isSchool = computed(() => /^(degrade|aplat)-ecole/.test(props.block.content.bar_fill ?? ''))

// Inherited by the Titre and Accordion bars of the section.
const barVariables = computed(() => fillVariables('bar', resolveFill(props.block.content.bar_fill, props.block.content.bar_fill_reverse, null, { layer: 'bar-gradient' })))
</script>

<style lang="scss" scoped>
// Target of the Anchors bar: land below the sticky nav + anchors bars.
.v-block-section {
  scroll-margin-top: calc(var(--navigation-menu-height) + var(--anchors-height));
}

// The school theme's ink only (_main.scss, .g-theme--school): the bars and
// banner keep their own fills.
.v-block-section--school {
  --color-text: var(--theme-school-ink);
  --color-accent: var(--theme-school-ink);
  --button-text: var(--theme-school-ink);
  --button-border: var(--theme-school-ink);

  color: var(--color-text);
}
</style>
