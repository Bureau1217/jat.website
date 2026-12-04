import type { TransitionProps } from 'vue'

/**
 * Page change driven by real events, not fixed delays (same principle as
 * JAV's ThePageTransition): the click starts everything at once.
 * 1. On click (plugins/pageTransition.ts), the navigation goes ahead right
 *    away — the next page's data starts loading — while the current page
 *    fades out (PAGE_COVER_MS) onto the page background.
 * 2. Swap: once the next page is actually loaded (Vue's <Transition> only
 *    swaps when its data has resolved), the old page is pinned where it is
 *    (position: fixed), the window jumps to the top underneath it
 *    (router.options.ts) and the new page fades in (PAGE_REVEAL_MS), while
 *    the navigation crossfades to its colors (NavigationMenu.vue).
 * 3. The Repères bar slides in a little after (app.vue).
 * A fast load (cached data) gives a short crossfade; a slow one shows the
 * page background until the page is there — never a fixed wait.
 */
export const PAGE_COVER_MS = 300
export const PAGE_REVEAL_MS = 400
/** Swap → end of the reveal (app.vue, NavigationMenu.vue: 0.4s). */
export const PAGE_CROSSFADE_MS = PAGE_REVEAL_MS
export const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)'

const swapListeners = new Set<() => void>()

/** Called at every swap (see 2.); returns the unsubscribe. */
export function onPageSwap(listener: () => void): () => void {
  swapListeners.add(listener)
  return () => swapListeners.delete(listener)
}

/** Called once, at the next swap. */
export function onNextPageSwap(listener: () => void): void {
  const unsubscribe = onPageSwap(() => {
    unsubscribe()
    listener()
  })
}

export function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 1. The page on screen fades out, without holding the navigation back. */
export function coverCurrentPage(): void {
  if (reducedMotion()) return
  const page = document.querySelector<HTMLElement>('main > .v-page')
  if (!page) return
  page.style.transition = `opacity ${PAGE_COVER_MS}ms ${EASE_IN_OUT}`
  page.style.opacity = '0'
  page.style.pointerEvents = 'none'
}

/** A navigation that did not happen (error, cancelled): the page comes back. */
export function uncoverCurrentPage(): void {
  const page = document.querySelector<HTMLElement>('main > .v-page')
  if (!page) return
  page.style.opacity = '1'
  page.style.removeProperty('pointer-events')
}

/** Set on every page route (plugins/pageTransition.ts). JS-driven: css false, default mode (both at once). */
export const pageTransition: TransitionProps = {
  name: 'page',
  css: false,

  onLeave(el, done) {
    const page = el as HTMLElement
    // Pinned where it is on screen, out of the flow: the new page takes its
    // place and the scroll can reset without moving it.
    const rect = page.getBoundingClientRect()
    // It keeps its own colors: the app's theme class switches to the new
    // page's at the swap (usePageTheme), and the theme variables cascade.
    const theme = [...(page.closest('.v-app')?.classList ?? [])].find(name => name.startsWith('u-theme--'))
    if (theme) page.classList.add(theme)
    Object.assign(page.style, {
      position: 'fixed',
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      zIndex: '10',
      pointerEvents: 'none'
    })
    swapListeners.forEach(listener => listener())

    if (reducedMotion() || getComputedStyle(page).opacity === '0') {
      done()
      return
    }
    // Still fading (the next page came fast): finish over the reveal.
    page.style.transition = `opacity ${PAGE_REVEAL_MS}ms ${EASE_IN_OUT}`
    page.style.opacity = '0'
    setTimeout(done, PAGE_REVEAL_MS)
  },

  onEnter(el, done) {
    const page = el as HTMLElement
    if (reducedMotion()) {
      done()
      return
    }
    page.style.opacity = '0'
    // Commit the hidden state before fading from it.
    void page.offsetHeight
    page.style.transition = `opacity ${PAGE_REVEAL_MS}ms ${EASE_IN_OUT}`
    page.style.opacity = '1'
    setTimeout(() => {
      page.style.removeProperty('transition')
      page.style.removeProperty('opacity')
      done()
    }, PAGE_REVEAL_MS)
  }
}
