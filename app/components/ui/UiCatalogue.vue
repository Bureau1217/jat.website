<template>
  <div v-if="top.length" class="v-block-accordion__top">
    <Blocks :blocks="top" :files="files" :pages="pages" />
  </div>
  <div class="ui-catalogue v-block-accordion__content">
    <!-- The list: picking a course shows it in the middle. -->
    <nav ref="listColumn" class="ui-catalogue__list u-flex u-flex--column u-gap-2xl" :aria-label="t('Liste des cours')">
      <!-- The candidature or inscription of the fiche shown. -->
      <UiButton v-if="button" :to="button.to" class="ui-catalogue__button">{{ button.label }}</UiButton>
      <div v-for="group in resolvedGroups" :key="group.label">
        <h4 class="ui-catalogue__group">{{ group.label }}</h4>
        <ol class="u-flex u-flex--column">
          <li v-for="program in group.programs" :key="program.uuid" class="ui-catalogue__entry">
            <UiDotItem :active="program.uuid === selected" @click="select(program.uuid)">{{ program.title }}</UiDotItem>
          </li>
        </ol>
      </div>
    </nav>

    <div class="ui-catalogue__main u-nested" aria-live="polite">
      <template v-if="program?.program">
        <h3 class="ui-catalogue__title">{{ program.title }}</h3>
        <Blocks :blocks="program.blocks" :files="program.files" :pages="program.pages" />
        <UiTeachersBox :program-id="program.id" class="ui-catalogue__teachers" />
      </template>
      <!-- Common to every course of the list (Inscriptions, Contact…). -->
      <Blocks :blocks="common" :files="files" :pages="pages" />
    </div>

    <aside v-if="program?.program?.aside.length" class="ui-catalogue__aside u-nested" :aria-label="t('Contenus liés')">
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
  immediate: !!id.value
})

const button = computed(() => formButton(program.value?.program?.formLink, program.value?.program?.formLabel, program.value?.pages))
</script>

<style lang="scss" scoped>
// Same spacing as the other sub-section layouts (UiSubsection).
.v-block-accordion__top {
  --block-spacing: var(--spacing-2xl);
}

.ui-catalogue {
  padding: var(--spacing-4xl) var(--accordion-gutter, var(--gutter));
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-areas: "list main aside";
  gap: var(--spacing-4xl);
  align-items: start;

  @media (max-width: $breakpoint-mobile) {
    grid-template-columns: 1fr;
    grid-template-areas: "list" "main" "aside";
    gap: var(--spacing-xl);
  }
}

// Same look as the 3-column Sommaire: ○ + label, ● + Gaya bold on the
// course shown; a title per group.
.ui-catalogue__list {
  grid-area: list;
  position: sticky;
  top: calc(var(--navigation-menu-height) + var(--anchors-height, 0px) + var(--spacing-xl));
  // Taller than the screen (long list): it scrolls on its own, then the page goes on.
  max-height: calc(100svh - var(--navigation-menu-height) - var(--anchors-height, 0px) - var(--spacing-xl) * 2);
  overflow-y: auto;
  // Thin bar in the text color, no track behind it.
  scrollbar-width: thin;
  scrollbar-color: currentColor transparent;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 2px;
    background: currentColor;
  }
  // Room under the last entry, so it can scroll up into easy view.
  padding-bottom: var(--spacing-4xl);
  font-size: 20px;
  line-height: 1.24;

  @media (max-width: $breakpoint-mobile) {
    position: static;
    max-height: none;
    overflow: visible;
    padding-bottom: 0;
    font-size: 17px;
  }

  ol {
    border-top: 3px solid currentColor;
  }

  :deep(.ui-dot-item) {
    align-items: center;
    gap: var(--spacing-m);
    width: 100%;
  }

  :deep(.ui-dot-item__dot) {
    width: 0.95em;
    height: 0.95em;
    margin-top: 0;
    border-width: 2px;
  }

  :deep(.ui-dot-item:hover .ui-dot-item__label) {
    text-decoration: none;
  }

  :deep(.ui-dot-item.is-active) {
    font-family: var(--font-accent);
    font-weight: 700;
  }
}

.ui-catalogue__button {
  align-self: flex-start;
}

.ui-catalogue__group {
  margin-bottom: var(--spacing-s);
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 16px;
}

.ui-catalogue__entry {
  padding-block: var(--spacing-s);
  border-bottom: 1px solid currentColor;
}

.ui-catalogue__main {
  grid-area: main;
  min-width: 0;
}

.ui-catalogue__title {
  padding-bottom: var(--spacing-s);
  border-bottom: 2px solid currentColor;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 22px;
  line-height: 1.24;
}

.ui-catalogue__teachers {
  margin-block: var(--spacing-xl);
}

.ui-catalogue__aside {
  grid-area: aside;
  min-width: 0;
}
</style>
