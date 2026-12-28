<template>
  <!-- The Repères bar is mounted by app.vue (it slides between pages, over
       the top of the opening banner: it takes no room). -->
  <article class="v-page-default">
    <UiPageHero
      v-if="page.hero.title"
      :title="page.hero.title"
      :signature="page.hero.signature"
      :fill-value="page.hero.fill"
      :text-color="page.hero.textColor"
    />
    <h1 v-else class="u-visually-hidden">{{ page.title }}</h1>
    <Blocks :blocks="page.blocks" :files="page.files" :pages="page.pages" />
  </article>
</template>

<script setup lang="ts">
import type { KqlPage } from '~~/shared/types/kql'

/**
 * Site page (jat.cms `default` template): optional banner ("Titre du
 * bandeau" filled — the home and Agenda pages open on their own blocks) +
 * blocks of the `body` field.
 */
defineProps<{
  page: KqlPage
}>()
</script>
