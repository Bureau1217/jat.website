<template>
  <div class="ui-three-columns">
    <nav v-if="summary.length || button" ref="summaryColumn" class="ui-three-columns__summary" :aria-label="t('Sommaire')">
      <!-- « Bouton vers un formulaire »: the candidature or inscription. -->
      <UiButton v-if="button" :to="button.to" class="ui-three-columns__button">{{ button.label }}</UiButton>
      <ol v-if="summary.length" class="ui-three-columns__entries u-flex u-flex--column">
        <li v-for="entry in summary" :key="entry.id" class="ui-three-columns__entry">
          <UiDotItem :href="`#${entry.id}`" :active="entry.id === activeId">{{ entry.text }}</UiDotItem>
        </li>
      </ol>
    </nav>
    <div class="ui-three-columns__main u-nested">
      <Blocks :blocks="body" :files="files" :pages="pages" />
    </div>
    <aside v-if="aside.length || $slots.aside" class="ui-three-columns__aside u-nested" :aria-label="t('Contenus liés')">
      <!-- Before the boxes chosen in the Panel (a formation's teachers). -->
      <slot name="aside" />
      <Blocks :blocks="aside" :files="files" :pages="pages" />
    </aside>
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
.ui-three-columns {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-areas: "summary main aside";
  gap: var(--spacing-4xl);
  align-items: start;

  @media (max-width: $breakpoint-mobile) {
    grid-template-columns: 1fr;
    grid-template-areas: "summary" "main" "aside";
    gap: var(--spacing-xl);
  }
}

.ui-three-columns__summary {
  grid-area: summary;
  position: sticky;
  top: calc(var(--navigation-menu-height) + var(--anchors-height) + var(--spacing-xl));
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
  // Mockup (« Les organismes »): a thick rule on top, a thin one under each
  // entry, ○ + label in Rebond, ● + label in Gaya bold on the current one.
  font-size: 20px;
  line-height: 1.24;

  @media (max-width: $breakpoint-mobile) {
    position: static;
    max-height: none;
    overflow: visible;
    padding-bottom: 0;
    font-size: 17px;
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

.ui-three-columns__entries {
  border-top: 3px solid currentColor;
}

.ui-three-columns__button {
  margin-bottom: var(--spacing-xl);
}

.ui-three-columns__entry {
  padding-block: var(--spacing-s);
  border-bottom: 1px solid currentColor;
}

.ui-three-columns__main {
  grid-area: main;
  min-width: 0;
}

.ui-three-columns__aside {
  grid-area: aside;
  min-width: 0;
}
</style>
