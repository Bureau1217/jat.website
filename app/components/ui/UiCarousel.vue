<template>
  <div class="v-ui-carousel g-flex g-flex--column g-gap-l" :class="`v-ui-carousel--${variant}`">
    <div
      ref="track"
      class="v-ui-carousel__track"
      tabindex="0"
      role="region"
      aria-roledescription="carrousel"
      :aria-label="t(label)"
      @scroll.passive="onScroll"
      @pointerenter="paused = true"
      @pointerleave="paused = false"
      @focusin="paused = true"
      @focusout="paused = false"
    >
      <figure v-for="(image, index) in images" :key="image.uuid" class="v-ui-carousel__slide" :aria-label="`${index + 1} ${t('sur')} ${images.length}`">
        <UiImage :file="image" cover :sizes="variant === 'row' ? '(max-width: 900px) 100vw, 40vw' : '100vw'" :eager="variant !== 'row' && index === 0" />
      </figure>
    </div>

    <div v-if="variant === 'row'" class="v-ui-carousel__controls g-flex g-flex--align-center g-flex--justify-center g-gap-xs">
      <button type="button" class="v-ui-carousel__arrow v-ui-carousel__arrow--prev" :aria-label="t('Photos précédentes')" :disabled="current === 0" @click="go(-1)" />
      <span class="v-ui-carousel__counter" aria-live="polite">{{ current + 1 }}|{{ images.length }}</span>
      <button type="button" class="v-ui-carousel__arrow" :aria-label="t('Photos suivantes')" :disabled="isAtEnd" @click="go(1)" />
    </div>

    <div v-else class="v-ui-carousel__dots g-flex g-flex--justify-center g-gap-s">
      <button
        v-for="(image, index) in images"
        :key="image.uuid"
        type="button"
        class="v-ui-carousel__dot"
        :class="{ 'is-active': index === current }"
        :aria-label="`${t('Photo')} ${index + 1}`"
        :aria-current="index === current"
        @click="goTo(index); restartAutoplay()"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { KqlFile } from '~~/shared/types/kql'

/**
 * Horizontal photo carousel on native scroll-snap (swipe and keyboard come
 * for free). `row`: 3 photos per view with arrows + counter (Locaux).
 * `cover`: one full-width photo per view with dots (home page), moving on
 * by itself every few seconds.
 */
const props = withDefaults(defineProps<{
  images: KqlFile[]
  variant?: 'row' | 'cover'
  label?: string
}>(), {
  variant: 'row',
  label: 'Photos'
})

const track = ref<HTMLElement | null>(null)
const current = ref(0)
const isAtEnd = ref(props.images.length <= 1)

function slideWidth(): number {
  const slide = track.value?.querySelector<HTMLElement>('.v-ui-carousel__slide')
  if (!slide || !track.value) return 1
  const gap = Number.parseFloat(getComputedStyle(track.value).columnGap) || 0
  return slide.offsetWidth + gap
}

function onScroll() {
  const element = track.value
  if (!element) return
  current.value = Math.min(props.images.length - 1, Math.round(element.scrollLeft / slideWidth()))
  isAtEnd.value = element.scrollLeft + element.clientWidth >= element.scrollWidth - 2
}

function goTo(index: number) {
  track.value?.scrollTo({ left: index * slideWidth(), behavior: 'smooth' })
}

// Arrows move by one photo: the counter then reads like the mockup (1|26, 2|26…).
function go(direction: 1 | -1) {
  goTo(Math.max(0, Math.min(props.images.length - 1, current.value + direction)))
}

// Cover: moves on to the next photo every AUTOPLAY_MS, back to the first
// after the last. Paused while the pointer or the keyboard focus is on it,
// while the tab is hidden, and off for visitors who ask for reduced motion.
const AUTOPLAY_MS = 5000
const paused = ref(false)
let autoplay: ReturnType<typeof setInterval> | undefined

function startAutoplay() {
  if (props.variant !== 'cover' || props.images.length < 2) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  autoplay = setInterval(() => {
    if (paused.value || document.hidden) return
    goTo(current.value >= props.images.length - 1 ? 0 : current.value + 1)
  }, AUTOPLAY_MS)
}

// A dot clicked: the next automatic move waits a full interval.
function restartAutoplay() {
  clearInterval(autoplay)
  startAutoplay()
}

onMounted(() => {
  onScroll()
  startAutoplay()
})

onBeforeUnmount(() => clearInterval(autoplay))
</script>

<style lang="scss" scoped>
.v-ui-carousel__track {
  display: grid;
  grid-auto-flow: column;
  gap: var(--spacing-5xl);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 4px;
  }
}

.v-ui-carousel__slide {
  margin: 0;
  scroll-snap-align: start;
  overflow: hidden;
}

// 3 per view, 293 × 195 in the mockup.
.v-ui-carousel--row .v-ui-carousel__track {
  grid-auto-columns: calc((100% - 2 * var(--spacing-5xl)) / 3);

  @container (max-width: #{$breakpoint-mobile}) {
    grid-auto-columns: 80%;
    gap: var(--spacing-m);
  }
}

.v-ui-carousel--row .v-ui-carousel__slide {
  aspect-ratio: 293 / 195;
}

.v-ui-carousel--cover .v-ui-carousel__track {
  grid-auto-columns: 100%;
  gap: 0;
}

.v-ui-carousel--cover .v-ui-carousel__slide {
  aspect-ratio: 16 / 7;

  // Phone: taller than a landscape crop, so the photo reads.
  @container (max-width: #{$breakpoint-mobile}) {
    aspect-ratio: 1;
  }
}

.v-ui-carousel__counter {
  min-width: 57px;
  padding: var(--spacing-xs);
  font-size: 16px;
  line-height: 1.28;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

// The mockup's long arrow (assets/icons), tinted with the text color.
.v-ui-carousel__arrow {
  width: 74px;
  height: 24px;
  padding: 0;
  border: 0;
  background: currentColor;
  mask: url('~/assets/icons/arrow-long.svg') center / 74px 10px no-repeat;
  cursor: pointer;

  &:disabled {
    opacity: 0.3;
    cursor: default;
  }
}

.v-ui-carousel__arrow--prev {
  transform: rotate(180deg);
}

// Cover: the dots float over the bottom of the photo, in light blue
// (home mockup), so the carousel ends right on the photo's edge.
.v-ui-carousel--cover {
  position: relative;
}

.v-ui-carousel--cover .v-ui-carousel__dots {
  position: absolute;
  inset-inline: 0;
  bottom: var(--spacing-xl);
  color: var(--color-secondaire-5);
  pointer-events: none;

  .v-ui-carousel__dot {
    pointer-events: auto;
  }
}

.v-ui-carousel__dot {
  width: 10px;
  height: 10px;
  padding: 0;
  border: 1px solid currentColor;
  border-radius: 50%;
  background: transparent;
  // Buttons don't inherit the text color by default.
  color: inherit;
  cursor: pointer;

  &.is-active {
    background: currentColor;
  }
}
</style>
