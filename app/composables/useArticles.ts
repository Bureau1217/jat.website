import type { KqlArticle } from '~~/shared/types/kql'

/** Every published article — shared by every Actualités block of a page. */
export function useArticles() {
  const locale = useLocale()
  return useFetch<KqlArticle[]>('/api/articles', {
    query: { lang: locale },
    key: () => `articles:${locale.value}`,
    // Several components ask at once: they share one request (the default
    // « cancel » would abort it and send it again for each).
    dedupe: 'defer'
  })
}
