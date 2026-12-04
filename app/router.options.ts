import type { RouterConfig } from '@nuxt/schema'

/**
 * Changing page never shows the window scrolling: the jump happens at the
 * swap, under the old page pinned on screen while it fades out
 * (utils/pageTransition.ts). Anchor links within a page still scroll
 * smoothly (html { scroll-behavior: smooth }, main.scss).
 *
 * Anchors: vue-router scrolls the target to the very top of the window and
 * ignores CSS scroll-margin-top, so the section would land under the
 * sticky navigation + anchors bar. The target's own scroll-margin-top
 * (Section, UiTitle, Paragraph heading) is passed as the offset.
 */
function hashTarget(hash: string) {
  // By id, not querySelector: Kirby block ids may start with a digit
  // (« #3h57… »), which is not a valid CSS selector.
  const element = document.getElementById(decodeURIComponent(hash.slice(1)))
  if (!element) return { el: hash }
  // An explicit position rather than { el }: never below 0, so the first
  // section of a page (already under the bars at the top) lands on the top
  // of the page instead of being pushed up behind the bars.
  const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0
  return { top: Math.max(0, element.getBoundingClientRect().top + window.scrollY - margin) }
}

export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    if (to.path === from.path) {
      return to.hash && to.hash !== from.hash ? { ...hashTarget(to.hash), behavior: 'smooth' } : false
    }

    const nuxtApp = useNuxtApp()
    return new Promise((resolve) => {
      let done = false
      const jump = () => {
        if (done) return
        done = true
        // Measured at the swap, once the new page (and its target) is mounted.
        const target = savedPosition ?? (to.hash ? hashTarget(to.hash) : { top: 0 })
        resolve({ ...target, behavior: 'instant' })
      }
      onNextPageSwap(jump)
      // No transition (e.g. language switch, which remounts the app).
      nuxtApp.hooks.hookOnce('page:finish', () => { setTimeout(jump, 300) })
    })
  }
}
