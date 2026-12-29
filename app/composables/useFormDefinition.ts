import type { FormDefinition } from '~~/shared/types/forms'

// Part of the « Formulaire » feature (files listed in shared/types/forms.ts).

/** A form of « Formulaires et candidatures » by its page UUID ("page://…"), null when none. */
export function useFormDefinition(uuid: MaybeRefOrGetter<string | null | undefined>) {
  const locale = useLocale()
  const id = computed(() => toValue(uuid)?.replace(/^page:\/\//, '') ?? '')
  return useFetch<FormDefinition>(() => `/api/forms/${id.value}`, {
    query: { lang: locale },
    key: () => `form:${id.value}:${locale.value}`,
    // Several components ask at once: they share one request (the default
    // « cancel » would abort it and send it again for each).
    dedupe: 'defer',
    immediate: !!id.value
  })
}
