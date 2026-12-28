/**
 * Smooth opening / closing of <details> elements, with one open at a time
 * per group (data-group attribute): opening one folds the others of its
 * group. Used by UiDisclosure (one group for the whole page) and
 * UiTeamTable (member fiches). Hooked on the <summary> click, which
 * replaces the browser's instant toggle.
 */

const DURATION = 400
const EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'

const running = new WeakMap<HTMLDetailsElement, Animation>()

function duration(): number {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURATION
}

function summaryOf(details: HTMLDetailsElement): HTMLElement | null {
  return details.querySelector(':scope > summary')
}

/** Animates the height of `details` between two values, then cleans up. */
function animateHeight(details: HTMLDetailsElement, from: number, to: number, onFinish?: () => void): void {
  running.get(details)?.cancel()
  details.style.overflow = 'hidden'
  const animation = details.animate(
    { height: [`${from}px`, `${to}px`] },
    { duration: duration(), easing: EASING }
  )
  running.set(details, animation)
  animation.onfinish = () => {
    running.delete(details)
    onFinish?.()
    details.style.overflow = ''
  }
}

export function openDetails(details: HTMLDetailsElement): void {
  const from = details.getBoundingClientRect().height
  details.open = true
  animateHeight(details, from, details.scrollHeight)
}

export function closeDetails(details: HTMLDetailsElement): void {
  if (!details.open) return
  const from = details.getBoundingClientRect().height
  const to = summaryOf(details)?.getBoundingClientRect().height ?? 0
  animateHeight(details, from, to, () => {
    details.open = false
  })
}

/**
 * Keeps `element` at the same place on screen while the content above it
 * folds (another fiche of the group closing), for the whole animation.
 */
function keepInPlace(element: HTMLElement): void {
  const top = element.getBoundingClientRect().top
  const end = performance.now() + duration() + 50
  const follow = () => {
    const shift = element.getBoundingClientRect().top - top
    if (shift !== 0) window.scrollBy({ top: shift, behavior: 'instant' })
    if (performance.now() < end) requestAnimationFrame(follow)
  }
  requestAnimationFrame(follow)
}

/** <summary> click handler: toggles its <details> smoothly. */
export function toggleDetails(event: MouseEvent): void {
  // A link in the bar (courses, phone, e-mail) keeps its own behavior.
  if ((event.target as HTMLElement).closest('a')) return

  const summary = event.currentTarget as HTMLElement
  const details = summary.parentElement
  if (!(details instanceof HTMLDetailsElement)) return
  event.preventDefault()

  // Closing (or an opening still running): fold it.
  if (details.open && running.get(details)?.playState !== 'running') {
    closeDetails(details)
    return
  }
  if (details.open) return

  const group = details.dataset.group
  if (group) {
    document.querySelectorAll<HTMLDetailsElement>(`details[data-group="${group}"][open]`)
      .forEach(other => other !== details && closeDetails(other))
    keepInPlace(summary)
  }
  openDetails(details)
}
