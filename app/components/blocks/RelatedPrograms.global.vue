<template>
  <UiAsideBox v-if="programs.length" :title="t('Formations en lien')">
    <ul class="v-block-related-programs u-flex u-flex--column u-gap-s">
      <li v-for="program in programs" :key="program.id">
        <!-- To the formation's own page. -->
        <NuxtLink :to="pagePath(program)" class="v-block-related-programs__link u-flex u-flex--column u-gap-xxs">
          <span v-if="program.parentTitle" class="v-block-related-programs__group">{{ program.parentTitle }}</span>
          <span class="v-block-related-programs__title">{{ program.title }}</span>
        </NuxtLink>
      </li>
    </ul>
  </UiAsideBox>
</template>

<script setup lang="ts">
import type { RelatedProgramsContent } from '~~/shared/types/blocks'
import type { KqlBlock, KqlPageRefs } from '~~/shared/types/kql'

/** "Contenus liés" box of an Accordion "3 colonnes" sub-section. */
const props = defineProps<{
  block: KqlBlock<RelatedProgramsContent>
  pages?: KqlPageRefs
}>()

const programs = computed(() => resolvePageRefs(props.block.content.programs, props.pages))
</script>

<style lang="scss" scoped>
.v-block-related-programs__link {
  color: inherit;
  text-decoration: none;

  &:hover .v-block-related-programs__title {
    text-decoration: underline;
  }
}

.v-block-related-programs__group {
  font-size: 13px;
  text-transform: uppercase;
}

.v-block-related-programs__title {
  font-size: 18px;
  font-weight: 600;
}
</style>
