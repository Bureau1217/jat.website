<template>
  <article class="v-page-form">
    <UiPageHero
      :title="page.hero.title || page.title"
      :signature="page.hero.signature"
      :fill-value="page.hero.fill"
      :text-color="page.hero.textColor"
    />
    <Blocks :blocks="page.blocks" :files="page.files" :pages="page.pages" />
  </article>
</template>

<script setup lang="ts">
import type { KqlPage } from '~~/shared/types/kql'

/**
 * A form or application's own page (jat.cms `form` template, in
 * « Formulaires et candidatures »), built like a site page: banner (the
 * page title by default) and blocks, the form being its « Formulaire »
 * block. Buttons link here. Part of the « Formulaire » feature.
 */
defineProps<{
  page: KqlPage
}>()
</script>
