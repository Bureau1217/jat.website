<template>
  <div class="v-block-accordion">
    <UiDisclosure
      v-for="(item, index) in items"
      :key="index"
      :title="item.heading"
      :style="item.fill"
    >
      <!-- « Une fiche »: the content built in it. -->
      <UiProgramSubsection v-if="item.source === 'program' && item.program" :uuid="item.program" />
      <!-- « Une liste de fiches »: list on the left, the fiche picked in the middle. -->
      <UiCatalogue
        v-else-if="item.source === 'catalogue'"
        :top="item.catalogueTop"
        :groups="item.catalogue"
        :common="item.catalogueCommon"
        :files="files"
        :pages="pages"
      />
      <!-- « Construit ici ». -->
      <UiSubsection
        v-else
        :layout="item.layout"
        :top="item.top"
        :body="item.blocks"
        :aside="item.aside"
        :files="files"
        :pages="pages"
        :form-link="item.formLink"
        :form-label="item.formLabel"
      />
    </UiDisclosure>
  </div>
</template>

<script setup lang="ts">
import type { AccordionContent, AccordionItemContent, AccordionItemSource } from '~~/shared/types/blocks'
import type { KqlBlock, KqlFile, KqlPageRefs } from '~~/shared/types/kql'

/**
 * Sous-sections, each with its bar fill and one source of content
 * (jat.cms blocks/accordion.yml): built in it (« Simple » / « 3 colonnes »),
 * one fiche of « Formations, cours et ateliers », or a list of fiches.
 */

const props = defineProps<{
  block: KqlBlock<AccordionContent>
  files?: KqlFile[]
  pages?: KqlPageRefs
}>()

const items = computed(() => (props.block.content.items ?? []).map(item => ({
  heading: item.heading,
  source: itemSource(item),
  program: item.program?.[0] ?? null,
  layout: item.layout,
  blocks: parseKqlBlocks(item.body),
  aside: parseKqlBlocks(item.aside),
  top: parseKqlBlocks(item.top),
  formLink: item.form_link?.[0] ?? null,
  formLabel: item.form_label ?? null,
  catalogueTop: parseKqlBlocks(item.catalogue_top),
  catalogue: (item.catalogue ?? []).map(group => ({ label: group.group_label, programs: group.programs ?? [] })),
  catalogueCommon: parseKqlBlocks(item.catalogue_common),
  // Overrides the --bar-* fill inherited from the Section for this bar only.
  fill: fillVariables('bar', resolveFill(item.fill, item.fill_reverse, null, { layer: 'bar-gradient' }))
})))

/** Sub-sections saved before « Contenu » existed: a picked fiche wins. */
function itemSource(item: AccordionItemContent): AccordionItemSource {
  if (item.source) return item.source
  if (item.program?.length) return 'program'
  return (item.layout as string) === 'catalogue' ? 'catalogue' : 'manual'
}
</script>

<style lang="scss" scoped>
.v-block-accordion {
  // The page gutter, kept for the content: inside it --gutter is reset to 0.
  // No vertical padding: bars stack with no gap against a title bar, a
  // section banner or another accordion (site-wide rule); after text, the
  // text's own spacing separates them.
  --accordion-gutter: var(--gutter);
}

</style>
