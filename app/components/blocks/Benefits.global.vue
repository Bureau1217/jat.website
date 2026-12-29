<template>
  <div class="v-block-benefits g-block g-flex g-flex--column g-gap-4xl">
    <h3 v-if="block.content.heading" class="v-block-benefits__heading">{{ block.content.heading }}</h3>
    <ul class="v-block-benefits__list g-flex g-flex--wrap g-flex--justify-center g-gap-l">
      <li v-for="(item, index) in items" :key="index" class="v-block-benefits__item g-flex g-flex--column g-flex--align-center g-gap-xs">
        <div v-if="item.pictogram" class="v-block-benefits__pictogram g-flex g-flex--align-center g-flex--justify-center">
          <img :src="item.pictogram.url" alt="">
        </div>
        <h4 class="v-block-benefits__label">{{ item.heading }}</h4>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { BenefitsContent } from '~~/shared/types/blocks'
import type { KqlBlock, KqlFile } from '~~/shared/types/kql'

/** "Partenaires / Bénéfices": optional title, then pictogram (SVG or PNG) + label, always centered in the viewport. */
const props = defineProps<{
  block: KqlBlock<BenefitsContent>
  files?: KqlFile[]
}>()

const items = computed(() => (props.block.content.items ?? []).map(item => ({
  heading: item.heading,
  pictogram: resolveKqlFile(item.pictogram, props.files)
})))
</script>

<style lang="scss" scoped>
// Plain title of the mockup ("Jazz à Tours en quelques points"), not a bar.
.v-block-benefits__heading {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 40px;
  line-height: 1.12;
  letter-spacing: -0.02em;

  @media (max-width: $breakpoint-mobile) {
    font-size: 28px;
  }
}

.v-block-benefits__item {
  width: 200px;
  text-align: center;

  // Two per row on a phone, not a long single column.
  @container (max-width: #{$breakpoint-mobile}) {
    width: calc(50% - var(--spacing-l) / 2);
  }
}

.v-block-benefits__label {
  font-family: var(--font-body);
  font-size: 20px;
  line-height: 1.24;

  @media (max-width: $breakpoint-mobile) {
    font-size: 16px;
  }
}

// Decorative: the label right below carries the meaning. Each pictogram
// keeps its own drawn size (as in the mockup), centred in a box of the
// tallest one's height so the labels stay aligned.
.v-block-benefits__pictogram {
  width: 100%;
  height: fluid(75px, 115px);

  img {
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 100%;
  }
}
</style>
