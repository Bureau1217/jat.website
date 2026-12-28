/**
 * A sticky column taller than the screen (left column of the 3-column
 * layouts, of the course lists, of the forms) scrolls on its own; while it
 * is stuck, scrolling the page also moves it by the same amount, so its
 * end comes into view as the content goes by. Scrolling the column itself
 * still works, and goes on to the page once it reaches its end.
 */
export function useFollowPageScroll(column: Ref<HTMLElement | null>): void {
  let lastY = 0

  function onScroll(): void {
    const y = window.scrollY
    const delta = y - lastY
    lastY = y
    const element = column.value
    if (!element || delta === 0 || element.scrollHeight <= element.clientHeight) return

    // Only while stuck: before, the page already carries the column along.
    const { position, top } = getComputedStyle(element)
    if (position !== 'sticky') return
    if (element.getBoundingClientRect().top > Number.parseFloat(top) + 1) return

    element.scrollTop += delta
  }

  onMounted(() => {
    lastY = window.scrollY
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
}
