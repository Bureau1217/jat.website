<template>
  <div class="v-ui-three-columns">
    <nav v-if="summary.length || button" ref="summaryColumn" class="v-ui-three-columns__summary g-side-list" :aria-label="t('Sommaire')">
      <!-- « Bouton vers un formulaire »: the candidature or inscription. -->
      <UiButton v-if="button" :to="button.to" class="v-ui-three-columns__button">{{ button.label }}</UiButton>
      <ol v-if="summary.length" class="v-ui-three-columns__entries g-flex g-flex--column">
        <li v-for="entry in summary" :key="entry.id" class="v-ui-three-columns__entry">
          <UiDotItem :href="`#${entry.id}`" :active="entry.id === activeId">{{ entry.text }}</UiDotItem>
        </li>
      </ol>
    </nav>
    <div class="v-ui-three-columns__main g-nested">
      <Blocks :blocks="body" :files="files" :pages="pages" />
    </div>
    <aside v-if="aside.length || $slots.aside" class="v-ui-three-columns__aside g-nested" :aria-label="t('Contenus liés')">
      <!-- Before the boxes chosen in the Panel (a formation's teachers). -->
      <slot name="aside" />
      <Blocks :blocks="aside" :files="files" :pages="pages" />
    </aside>
    <!-- On a phone the Sommaire is hidden: the button comes at the very end. -->
    <UiButton v-if="button" :to="button.to" class="v-ui-three-columns__end-button">{{ button.label }}</UiButton>
  </div>
</template>

<script setup lang="ts">
import type { HeadingContent, ParagraphContent } from '~~/shared/types/blocks'
import type { KqlBlock, KqlFile, KqlPageRefs } from '~~/shared/types/kql'
import type { FormButton } from '~/utils/formButton'

/**
 * "3 colonnes" layout of an Accordion sub-section: Sommaire (generated) ·
 * content · Contenus liés. The
 * summary has one entry per title of the content — Paragraph titles and
 * Titre blocks — anchored by block id (see Paragraph / Heading), its dot
 * filled on the title being read.
 */
const props = defineProps<{
  body: KqlBlock[]
  aside: KqlBlock[]
  files?: KqlFile[]
  pages?: KqlPageRefs
  /** Above the summary (candidature, inscription). */
  button?: FormButton | null
}>()

const summary = computed(() => props.body
  .map((block) => {
    if (block.type === 'paragraph') return { id: block.id, text: (block.content as unknown as ParagraphContent).heading?.trim() ?? '' }
    if (block.type === 'heading') return { id: block.id, text: (block.content as unknown as HeadingContent).text?.trim() ?? '' }
    return { id: block.id, text: '' }
  })
  .filter(entry => entry.text !== ''))

// Taller than the screen: follows the page scroll once stuck.
const summaryColumn = ref<HTMLElement | null>(null)
useFollowPageScroll(summaryColumn)

// Active entry: the last title scrolled past the sticky bars.
const activeId = ref<string | null>(null)
let observer: IntersectionObserver | null = null

function observeTitles(): void {
  observer?.disconnect()
  if (!summary.value.length) return
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) activeId.value = entry.target.id
    }
  }, { rootMargin: '-20% 0px -70% 0px' })
  for (const entry of summary.value) {
    const title = document.getElementById(entry.id)
    if (title) observer.observe(title)
  }
}

onMounted(observeTitles)
watch(summary, () => nextTick(observeTitles))
onBeforeUnmount(() => observer?.disconnect())
</script>

<style lang="scss" scoped>
.v-ui-three-columns {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-areas: "summary main aside";
  gap: var(--spacing-4xl);
  align-items: start;

  @container (max-width: #{$breakpoint-mobile}) {
    grid-template-columns: 1fr;
    grid-template-areas: "main" "aside" "button";
    gap: var(--spacing-xl);
  }
}

.v-ui-three-columns__summary {
  grid-area: summary;

  // Phone: no Sommaire (nor its button, repeated at the end).
  @container (max-width: #{$breakpoint-mobile}) {
    display: none;
  }
}

.v-ui-three-columns__end-button {
  display: none;

  @container (max-width: #{$breakpoint-mobile}) {
    display: inline-flex;
    justify-self: start;
  }
}

.v-ui-three-columns__entries {
  border-top: 3px solid currentColor;
}

.v-ui-three-columns__button {
  margin-bottom: var(--spacing-xl);
}

.v-ui-three-columns__entry {
  padding-block: var(--spacing-s);
  border-bottom: 1px solid currentColor;
}

.v-ui-three-columns__main {
  grid-area: main;
  min-width: 0;
}

.v-ui-three-columns__aside {
  grid-area: aside;
  min-width: 0;
}

.v-ui-three-columns__end-button {
  grid-area: button;
}
</style>
