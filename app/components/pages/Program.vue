<template>
  <article class="v-page-program">
    <UiPageHero :title="page.title" :signature="page.parentTitle" />

    <!-- Content built in the fiche, as under an Accordion bar. -->
    <UiSubsection
      v-if="hasContent && page.program"
      :layout="page.program.layout"
      :top="page.program.top"
      :body="page.blocks"
      :aside="page.program.aside"
      :files="page.files"
      :pages="page.pages"
      :program-id="page.id"
      :form-link="page.program.formLink"
      :form-label="page.program.formLabel"
    />

    <!-- Fiche not built yet: its teachers in a bar, as before. -->
    <UiDisclosure v-if="!hasContent && teachers.length" :title="t('Enseignant·es')" open>
      <UiTeamTable :members="teachers" class="g-block" />
    </UiDisclosure>
  </article>
</template>

<script setup lang="ts">
import type { KqlPage } from '~~/shared/types/kql'

/**
 * A formation, course or workshop (jat.cms `program` template), its
 * category (parent page) as the banner signature: the content built in its
 * fiche, its teachers leading the right column — the published team members
 * whose « Cours » field holds it (reverse relation).
 */
const props = defineProps<{
  page: KqlPage
}>()

const hasContent = computed(() => props.page.blocks.length > 0 || (props.page.program?.top.length ?? 0) > 0)

const { data: teams } = await useTeams()
const teachers = computed(() => (teams.value ?? [])
  .flatMap(team => team.members)
  .filter(member => member.courses.some(course => course.id === props.page.id)))
</script>
