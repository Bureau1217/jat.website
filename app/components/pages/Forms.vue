<template>
  <article class="v-page-forms">
    <UiPageHero :title="page.title" />
    <ul class="v-page-forms__list u-block">
      <li v-for="form in page.children" :key="form.id" class="v-page-forms__item">
        <NuxtLink :to="pagePath(form)" class="v-page-forms__title">{{ form.title }}</NuxtLink>
      </li>
    </ul>
  </article>
</template>

<script setup lang="ts">
import type { KqlPage } from '~~/shared/types/kql'

/** « Formulaires et candidatures » (jat.cms `forms` template): links to every published form. */
defineProps<{
  page: KqlPage
}>()
</script>

<style lang="scss" scoped>
.v-page-forms__list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-4xl) var(--spacing-5xl);

  @media (max-width: $breakpoint-mobile) {
    grid-template-columns: 1fr;
    gap: var(--spacing-2xl);
  }
}

.v-page-forms__item {
  padding-top: var(--spacing-m);
  border-top: 1px solid currentColor;
}

.v-page-forms__title {
  font-family: var(--font-heading);
  font-size: 32px;
  line-height: 1;
  text-transform: uppercase;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}
</style>
