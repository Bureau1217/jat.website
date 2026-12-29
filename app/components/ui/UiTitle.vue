<template>
  <div :class="['v-ui-title', `v-ui-title--${variant}`, variant === 'bar' ? 'g-block' : 'g-gutter-x']" :style="fillStyle">
    <h2 :id="anchor" class="v-ui-title__text">{{ text }}</h2>
  </div>
</template>

<script setup lang="ts">
import type { RawToggle } from '~~/shared/types/blocks'

/**
 * A section-level title (h2), in one of the two displays of the mockup:
 * - `bar` (« Bandeau »): a full-width colored bar, the « Barre de section »;
 * - `banner` (« Pleine page »): the « Bandeau H1 » chapter break, filling
 *   the screen under the sticky bars.
 * Used for a section's name (Section.global.vue) and the Titre block
 * (Heading.global.vue). Fill: its own if given, else the section's
 * (--bar-* / --hero-*), else the page theme.
 */
const props = withDefaults(defineProps<{
  text: string
  variant?: 'bar' | 'banner'
  /** Target of anchor links (3-column Sommaire, router offset). */
  anchor?: string
  fill?: string | null
  fillReverse?: RawToggle | null
  /** « Couleur du texte »: over the fill's own, or the theme's. */
  textColor?: string | null
}>(), {
  variant: 'bar',
  anchor: undefined,
  fill: null,
  fillReverse: null,
  textColor: null
})

const fillStyle = computed(() => {
  const name = props.variant === 'banner' ? 'hero' : 'bar'
  const style = fillVariables(name, resolveFill(props.fill, props.fillReverse, props.textColor, { layer: props.variant === 'banner' ? 'gradient' : 'bar-gradient' }))
  // Without its own fill, the text color still applies on the section's / theme's.
  const color = fillAndText(null, props.textColor).color
  return color ? { ...style, [`--${name}-text`]: color } : style
})
</script>

<style lang="scss" scoped>
.v-ui-title__text {
  // Lands below the sticky nav + anchors bars when linked to.
  scroll-margin-top: calc(var(--navigation-menu-height) + var(--anchors-height) + var(--spacing-xl));
}

// « Bandeau »: full-width colored bar, filled by the section's bar fill or
// else the page theme. Mockup: 119px high at 1440px, title centered in it.
.v-ui-title--bar {
  display: flex;
  align-items: center;
  min-height: 119px;
  padding-block: var(--spacing-m);
  background: var(--bar-fill, var(--theme-bar-gradient));
  color: var(--bar-text, var(--theme-text));

  @container (max-width: #{$breakpoint-mobile}) {
    min-height: 72px;
  }

  .v-ui-title__text {
    font-size: 72px;
    line-height: 1.07;
    text-transform: uppercase;

    @media (max-width: $breakpoint-mobile) {
      font-size: 36px;
    }
  }
}

// « Pleine page »: fills the whole window under the navigation (the
// Repères bar lies over its top, it takes no room: Anchors.vue), as the
// 730 px banners of the mockup do on a 1440 × 900 screen; capped on very
// tall screens.
.v-ui-title--banner {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: min(calc(100svh - var(--navigation-menu-height)), 1100px);
  // The Repères bar's height on top: the title is centered in what shows.
  padding-block: calc(var(--spacing-5xl) + var(--anchors-height)) var(--spacing-5xl);
  background: var(--hero-fill, var(--theme-gradient));
  color: var(--hero-text, var(--theme-text));
  text-align: center;

  // Phone: most of the screen, not all of it (one per section).
  @container (max-width: #{$breakpoint-mobile}) {
    min-height: 60svh;
  }

  // Fluid: a long word (« PROFESSIONNALISANTES ») fits a phone's width;
  // hyphenation as a last resort.
  .v-ui-title__text {
    font-size: fluid(30px, 90px);
    line-height: 1.2;
    text-transform: uppercase;
    overflow-wrap: break-word;
    hyphens: auto;
  }
}

// Inside a column or an accordion: a plain label above its content, in
// either display. (The whole selector goes in :global() — `:global(.a) .b`
// compiles to `.a`.)
:global(.g-nested .v-ui-title) {
  display: block;
  min-height: 0;
  padding: var(--block-spacing) var(--gutter) 0;
  background: none;
  color: inherit;
  text-align: left;
}

:global(.g-nested .v-ui-title__text) {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 20px;
  line-height: 1.24;
  text-transform: none;
}
</style>
