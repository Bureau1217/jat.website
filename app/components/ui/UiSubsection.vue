<template>
  <div v-if="isThreeColumns && top.length" class="v-block-accordion__top">
    <Blocks :blocks="top" :files="files" :pages="pages" />
  </div>
  <UiThreeColumns
    v-if="isThreeColumns"
    class="v-block-accordion__content"
    :body="body"
    :aside="aside"
    :files="files"
    :pages="pages"
    :button="button"
  >
    <template v-if="programId" #aside>
      <UiTeachersBox :program-id="programId" />
    </template>
  </UiThreeColumns>
  <div v-else class="v-block-accordion__content u-nested">
    <UiButton v-if="button" :to="button.to" class="v-block-accordion__button">{{ button.label }}</UiButton>
    <Blocks :blocks="body" :files="files" :pages="pages" />
    <UiTeachersBox v-if="programId" :program-id="programId" class="v-block-accordion__teachers" />
  </div>
</template>

<script setup lang="ts">
import type { KirbyPageRef, KqlBlock, KqlFile, KqlPageRefs } from '~~/shared/types/kql'

/**
 * Content of a sub-section: « Simple » (blocks) or « 3 colonnes » (top of
 * the fiche, Sommaire · content · Contenus liés). Built in an Accordion
 * sub-section or in a formation (jat.cms `program` page), shown under an
 * Accordion bar or on the formation's own page.
 */
const props = defineProps<{
  layout: string
  top: KqlBlock[]
  body: KqlBlock[]
  aside: KqlBlock[]
  files?: KqlFile[]
  pages?: KqlPageRefs
  /** A formation's content: its teachers lead the « Contenus liés » column. */
  programId?: string
  /** « Bouton vers un formulaire »: "page://<uuid>" of the form page, and its text. */
  formLink?: KirbyPageRef | null
  formLabel?: string | null
}>()

const isThreeColumns = computed(() => props.layout === 'three_columns')
// Above the summary, or above the content in « Simple ».
const button = computed(() => formButton(props.formLink, props.formLabel, props.pages))
</script>

<style lang="scss" scoped>
// Full width under the bar: a cover image spans the page, other blocks
// keep the page gutter.
.v-block-accordion__top {
  --block-spacing: var(--spacing-2xl);
}

.v-block-accordion__content {
  padding: var(--spacing-4xl) var(--accordion-gutter, var(--gutter));
}

.v-block-accordion__button {
  margin-bottom: var(--spacing-xl);
}

// « Simple » layout: no right column, the teachers come under the content.
.v-block-accordion__teachers {
  max-width: var(--content-max-width);
}
</style>
