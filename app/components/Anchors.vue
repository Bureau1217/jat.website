<template>
  <nav v-if="items.length" class="v-anchors g-gutter-x" :class="`g-theme--${pageTheme(path)}`" :style="colors" :aria-label="t(anchors.length ? 'Sections de la page' : 'Pages de la rubrique')">
    <ul ref="list" class="v-anchors__list g-flex g-flex--align-center">
      <li v-for="item in items" :key="item.id">
        <NuxtLink
          :to="item.to"
          class="v-anchors__link g-flex g-flex--align-center g-gap-xs"
          :class="{ 'is-active': item.isActive }"
          :aria-current="item.isActive ? (anchors.length ? 'location' : 'page') : undefined"
        >
          <span class="v-anchors__marker" aria-hidden="true" />
          {{ item.label }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import type { KqlBlock, KqlFillValue } from '~~/shared/types/kql'
import { stripLocale } from '~~/shared/utils/locales'

/**
 * "Repères" bar under the navigation (mockup G1): the sections of the page
 * when it has named ones, else the listed subpages of its section of the
 * site (e.g. the Espaces). Mounted once by app.vue, which passes the page
 * it belongs to: the path is a prop, not the route, so a bar sliding away
 * keeps the content and colors of the page it is leaving.
 */
const props = defineProps<{
  /** Path of the page (current locale) the bar belongs to. */
  path: string
  blocks?: KqlBlock[]
  /** « Fond de la barre des repères » and its text color, picked on the page. */
  fill?: KqlFillValue | null
  textColor?: string | null
}>()

// Over the theme's colors (--theme-anchors-*), so the marker follows too.
const colors = computed(() => {
  const { background, color } = fillAndText(props.fill, props.textColor)
  return {
    ...(background ? { '--theme-anchors-background': background } : {}),
    ...(color ? { '--theme-anchors-text': color } : {})
  }
})

const { data: nav } = await useSiteNav()

const anchors = computed(() => sectionAnchors(props.blocks))
const activeId = ref<string | null>(null)

// Subpages of the top-level page this route belongs to.
const sectionPages = computed(() => {
  const slug = stripLocale(props.path).split('/').find(Boolean)
  const section = (nav.value ?? []).find(item => item.uri === slug)
  return section?.children ?? []
})

const items = computed(() => anchors.value.length
  ? anchors.value.map(anchor => ({
      id: anchor.id,
      label: anchor.label,
      to: { hash: `#${anchor.id}` },
      isActive: anchor.id === activeId.value
    }))
  : sectionPages.value.map(page => ({
      id: page.id,
      label: page.title,
      to: pagePath(page),
      isActive: stripLocale(props.path) === `/${page.uri}`
    })))

// The active anchor is the last section whose top has scrolled past the
// sticky bars: a thin observation band right below them.
let observer: IntersectionObserver | null = null

function observeSections(): void {
  observer?.disconnect()
  // The nav height is fluid (clamp/min/max): measured, not parsed.
  const barsHeight = cssLengthToPx('calc(var(--navigation-menu-height) + var(--anchors-height))')

  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) activeId.value = entry.target.id
    }
  }, { rootMargin: `-${barsHeight}px 0px -60% 0px` })

  for (const anchor of anchors.value) {
    const section = document.getElementById(anchor.id)
    if (section) observer.observe(section)
  }
}

// On a phone the bar scrolls sideways: keep the current item in view.
const list = useTemplateRef<HTMLUListElement>('list')

function revealActive(): void {
  const active = list.value?.querySelector<HTMLElement>('.is-active')
  if (!list.value || !active || list.value.scrollWidth <= list.value.clientWidth) return
  const item = active.getBoundingClientRect()
  const bar = list.value.getBoundingClientRect()
  const offset = item.left + item.width / 2 - (bar.left + bar.width / 2)
  list.value.scrollBy({ left: offset, behavior: reducedMotion() ? 'auto' : 'smooth' })
}

watch(activeId, () => nextTick(revealActive))
onMounted(() => {
  observeSections()
  revealActive()
})
watch(anchors, () => nextTick(observeSections))
onBeforeUnmount(() => observer?.disconnect())
</script>

<style lang="scss" scoped>
// Sticks right under the navigation menu, laid over the top of the page:
// it takes no room (negative margin), so the page doesn't move when it
// slides in or out (app.vue). Pages with a bar open on a full-screen banner.
.v-anchors {
  position: sticky;
  top: var(--navigation-menu-height);
  margin-bottom: calc(-1 * var(--anchors-height));
  z-index: 999;
  background: var(--theme-anchors-background);
  color: var(--theme-anchors-text);
}

// Centered on the page, 40px apart. Too many items for the width scroll
// sideways rather than wrap (« safe »: when they overflow, start from the
// left instead of cutting the first ones off).
.v-anchors__list {
  justify-content: safe center;
  gap: var(--spacing-3xl);
  height: var(--anchors-height);
  overflow-x: auto;
  scrollbar-width: none;
  white-space: nowrap;

  @media (max-width: $breakpoint-mobile) {
    justify-content: flex-start;
    gap: var(--spacing-xl);
  }
}

// One line each: the bar scrolls sideways (flex items wrap their text
// otherwise, nowrap on the list doesn't reach them).
.v-anchors__list > li {
  flex-shrink: 0;
}

.v-anchors__link {
  white-space: nowrap;
  font-size: 16px;

  @media (max-width: $breakpoint-mobile) {
    font-size: 14px;
  }

  font-weight: 700;
  line-height: 1.28;
  text-decoration: none;
}

// Radio-like dot, filled on the current section / page.
.v-anchors__marker {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border: 1px solid currentColor;
  border-radius: 50%;

  .is-active & {
    background: currentColor;
  }
}
</style>
