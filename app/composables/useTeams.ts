import type { KqlTeam } from '~~/shared/types/kql'

/** Every published team with its members — shared by every Team block of a page. */
export function useTeams() {
  const locale = useLocale()
  return useFetch<KqlTeam[]>('/api/teams', {
    query: { lang: locale },
    key: () => `teams:${locale.value}`,
    // Several components ask at once: they share one request (the default
    // « cancel » would abort it and send it again for each).
    dedupe: 'defer'
  })
}
