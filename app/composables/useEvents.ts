import type { KqlEvent } from '~~/shared/types/kql'

/** Every event of the Agenda, most recent first — shared by every News block of a page. */
export function useEvents() {
  const locale = useLocale()
  return useFetch<KqlEvent[]>('/api/events', {
    query: { lang: locale },
    key: () => `events:${locale.value}`,
    // Several components ask at once: they share one request (the default
    // « cancel » would abort it and send it again for each).
    dedupe: 'defer'
  })
}
