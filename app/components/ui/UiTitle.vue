<template>
  <div :class="['ui-title', `ui-title--${variant}`, variant === 'bar' ? 'u-block' : 'u-gutter-x']" :style="fillStyle">
    <h2 :id="anchor" class="ui-title__text">{{ text }}</h2>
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
}>(), {
  variant: 'bar',
  anchor: undefined,
  fill: null,
  fillReverse: null
})

const fillStyle = computed(() => fillVariables(props.variant === 'banner' ? 'hero' : 'bar', resolveFill(props.fill, props.fillReverse)))
</script>

<style lang="scss" scoped>
.ui-title__text {
  // Lands below the sticky nav + anchors bars when linked to.
  scroll-margin-top: calc(var(--navigation-menu-height) + var(--anchors-height) + var(--spacing-xl));
}

// « Bandeau »: full-width colored bar, filled by the section's bar fill or
// else the page theme. Mockup: 119px high at 1440px, title centered in it.
.ui-title--bar {
  display: flex;
  align-items: center;
  min-height: 119px;
  padding-block: var(--spacing-m);
  background: var(--bar-fill, var(--theme-bar-gradient));
  color: var(--bar-text, var(--theme-text));

  @media (max-width: $breakpoint-mobile) {
    min-height: 72px;
  }

  .ui-title__text {
    font-size: 72px;
    line-height: 1.07;
    text-transform: uppercase;

    @media (max-width: $breakpoint-mobile) {
      font-size: 36px;
    }
  }
}

// « Pleine page »: fills the screen under the sticky bars, as the 730 px
// banners of the mockup do on a 1440 × 900 screen.
.ui-title--banner {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100svh - var(--navigation-menu-height) - var(--anchors-height));
  padding-block: var(--spacing-5xl);
  background: var(--hero-fill, var(--theme-gradient));
  color: var(--hero-text, var(--theme-text));
  text-align: center;

  @media (max-width: $breakpoint-mobile) {
    min-height: 280px;
  }

  // Fluid: a long word (« PROFESSIONNALISANTES ») fits a phone's width;
  // hyphenation as a last resort.
  .ui-title__text {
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
:global(.u-nested .ui-title) {
  display: block;
  min-height: 0;
  padding: var(--block-spacing) var(--gutter) 0;
  background: none;
  color: inherit;
  text-align: left;
}

:global(.u-nested .ui-title__text) {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 20px;
  line-height: 1.24;
  text-transform: none;
}
</style>
