/**
 * Every page route uses the JS page transition (utils/pageTransition.ts),
 * through its meta: transition hooks are functions, which nuxt.config.ts
 * can't hold. Set on the server too, so both render the same wrapper.
 *
 * On click, the page on screen fades out while the next one loads; the
 * window jumps to the top under it at the swap (router.options.ts).
 *
 * Also keeps the displayed path: the colors of the site (usePageTheme)
 * follow the page on screen, switching at the swap, not on click.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()
  const displayedPath = useState('displayed-path', () => router.currentRoute.value.path)

  router.beforeEach((to) => {
    to.meta.pageTransition = pageTransition
  })

  if (import.meta.client) {
    // The page on screen fades out at once, while the next one loads
    // (utils/pageTransition.ts) — the navigation is never held back. Not
    // for a hash link within the page, nor the first render.
    router.beforeEach((to, from) => {
      if (from.matched.length && to.path !== from.path) coverCurrentPage()
    })
    router.afterEach((_to, _from, failure) => {
      if (failure) uncoverCurrentPage()
    })
    router.onError(uncoverCurrentPage)

    const syncPath = () => {
      displayedPath.value = router.currentRoute.value.path
    }
    onPageSwap(syncPath)
    // No transition (e.g. language switch, which remounts the app).
    nuxtApp.hook('page:finish', () => {
      setTimeout(syncPath, 300)
    })
  }
})
