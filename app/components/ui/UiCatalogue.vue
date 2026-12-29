<template>
  <div v-if="top.length" class="v-block-accordion__top">
    <Blocks :blocks="top" :files="files" :pages="pages" />
  </div>
  <div class="v-ui-catalogue v-block-accordion__content">
    <!-- The list: picking a course shows it in the middle. -->
    <nav ref="listColumn" class="v-ui-catalogue__list g-side-list g-flex g-flex--column g-gap-2xl" :aria-label="t('Liste des cours')">
      <!-- The candidature or inscription of the fiche shown. -->
      <UiButton v-if="button" :to="button.to" class="v-ui-catalogue__button">{{ button.label }}</UiButton>
      <div v-for="group in resolvedGroups" :key="group.label">
        <h4 class="v-ui-catalogue__group">{{ group.label }}</h4>
        <ol class="g-flex g-flex--column">
          <li v-for="program in group.programs" :key="program.uuid" class="v-ui-catalogue__entry">
            <UiDotItem :active="program.uuid === selected" @click="select(program.uuid)">{{ program.title }}</UiDotItem>
          </li>
        </ol>
      </div>
    </nav>

    <div class="v-ui-catalogue__main g-nested" aria-live="polite">
      <template v-if="program?.program">
        <h3 class="v-ui-catalogue__title">{{ program.title }}</h3>
        <Blocks :blocks="program.blocks" :files="program.files" :pages="program.pages" />
        <UiTeachersBox :program-id="program.id" class="v-ui-catalogue__teachers" />
      </template>
      <!-- Common to every course of the list (Inscriptions, Contact…). -->
      <Blocks :blocks="common" :files="files" :pages="pages" />
    </div>

    <aside v-if="program?.program?.aside.length" class="v-ui-catalogue__aside g-nested" :aria-label="t('Contenus liés')">
      <Blocks :blocks="program.program.aside" :files="program.files" :pages="program.pages" />
    </aside>
  </div>
</template>

<script setup lang="ts">
import type { KqlBlock, KqlFile, KqlPage, KqlPageRefs } from '~~/shared/types/kql'

/**
 * « Liste de cours » layout of an Accordion sub-section (Cours
 * d'instruments, Stages & Ateliers): on the left the courses, by group;
 * in the middle the course picked (its content from its fiche, its
 * teachers, then the text common to the list); on the right its
 * « Contenus liés ». The first course is shown to begin with.
 */
const props = defineProps<{
  top: KqlBlock[]
  groups: Array<{ label: string, programs: string[] }>
  /** Shown under every course. */
  common: KqlBlock[]
  files?: KqlFile[]
  pages?: KqlPageRefs
}>()

// Unpublished or deleted courses are left out.
const resolvedGroups = computed(() => props.groups
  .map(group => ({ label: group.label, programs: resolvePageRefs(group.programs, props.pages) }))
  .filter(group => group.programs.length))

// Taller than the screen: follows the page scroll once stuck.
const listColumn = ref<HTMLElement | null>(null)
useFollowPageScroll(listColumn)

const selected = ref(resolvedGroups.value[0]?.programs[0]?.uuid ?? '')

function select(uuid: string): void {
  selected.value = uuid
}

const locale = useLocale()
const id = computed(() => selected.value.replace(/^page:\/\//, ''))
const { data: program } = await useFetch<KqlPage>(() => `/api/programs/${id.value}`, {
  query: { lang: locale },
  key: () => `program:${id.value}:${locale.value}`,
  // Lazy: a page change doesn't wait for the formations of its (closed)
  // accordions, they load once the page is shown. The server still renders
  // them on a first visit.
  lazy: true,
  dedupe: 'defer',
  immediate: !!id.value
})

const button = computed(() => formButton(program.value?.program?.formLink, program.value?.program?.formLabel, program.value?.pages))
</script>

<style lang="scss" scoped>
// Same spacing as the other sub-section layouts (UiSubsection).
.v-block-accordion__top {
  --block-spacing: var(--spacing-2xl);
}

.v-ui-catalogue {
  padding: var(--spacing-4xl) var(--accordion-gutter, var(--gutter));
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-areas: "list main aside";
  gap: var(--spacing-4xl);
  align-items: start;

  @container (max-width: #{$breakpoint-mobile}) {
    grid-template-columns: 1fr;
    grid-template-areas: "list" "main" "aside";
    gap: var(--spacing-xl);
  }
}

// Same look as the 3-column Sommaire: ○ + label, ● + Gaya bold on the
// course shown; a title per group.
.v-ui-catalogue__list {
  grid-area: list;

  ol {
    border-top: 3px solid currentColor;
  }
}

.v-ui-catalogue__button {
  align-self: flex-start;
}

.v-ui-catalogue__group {
  margin-bottom: var(--spacing-s);
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 16px;
}

.v-ui-catalogue__entry {
  padding-block: var(--spacing-s);
  border-bottom: 1px solid currentColor;
}

.v-ui-catalogue__main {
  grid-area: main;
  min-width: 0;
}

.v-ui-catalogue__title {
  padding-bottom: var(--spacing-s);
  border-bottom: 2px solid currentColor;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 22px;
  line-height: 1.24;
}

.v-ui-catalogue__teachers {
  margin-block: var(--spacing-xl);
}

.v-ui-catalogue__aside {
  grid-area: aside;
  min-width: 0;
}
</style>
