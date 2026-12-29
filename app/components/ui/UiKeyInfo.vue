<template>
  <dl class="v-ui-key-info g-flex g-flex--column g-gap-2xl">
    <div v-for="(item, index) in items" :key="index" class="g-flex g-flex--column g-gap-xs">
      <dt class="v-ui-key-info__label">{{ item.label }}</dt>
      <dd class="v-ui-key-info__text">
        <UiRichText :html="item.html" />
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
/**
 * Label / text pairs, each paragraph arrowed (fiches formation / concert):
 * Infos clés block, event page. `html`: writer HTML.
 */
defineProps<{
  items: Array<{ label: string, html: string }>
}>()
</script>

<style lang="scss" scoped>
.v-ui-key-info__label {
  font-weight: 700;
  font-size: 20px;
  line-height: 1.24;
}

.v-ui-key-info__text {
  margin: 0;

  // Writer HTML: v-html content, hence :deep().
  :deep(p),
  :deep(li) {
    font-size: 20px;
    line-height: 1.24;
    margin-bottom: var(--spacing-xxs);
  }

  // Every line of the design starts with an arrow: one per paragraph / list
  // item, so editors never type it.
  :deep(p)::before,
  :deep(li)::before {
    content: '→ ';
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 0;
    list-style: none;
  }

  // Organisations, key words: Gaya in the design.
  :deep(strong) {
    font-family: var(--font-accent);
    font-weight: 400;
  }

  @media (max-width: $breakpoint-mobile) {
    :deep(p),
    :deep(li) {
      font-size: 18px;
    }
  }
}
</style>
