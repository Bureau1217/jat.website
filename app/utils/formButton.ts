import type { KirbyPageRef, KqlPageRefs } from '~~/shared/types/kql'

export interface FormButton {
  to: string
  label: string
}

/**
 * « Bouton vers un formulaire » of a fiche or sub-section (jat.cms
 * fields/form_link): the form page, resolved in `pages`, and the button
 * text — the one typed, else « Candidater » for a candidature page,
 * « S'inscrire » for any other form. Null when no form is picked, or it is
 * unpublished.
 */
export function formButton(ref: KirbyPageRef | null | undefined, label: string | null | undefined, pages: KqlPageRefs | undefined): FormButton | null {
  const page = ref ? pages?.[ref] : undefined
  if (!page) return null
  const isCandidature = (page.uri.split('/').pop() ?? '').startsWith('candidature')
  const english = currentLocale() === 'en'
  const fallback = isCandidature ? (english ? 'Apply' : 'Candidater') : (english ? 'Register' : 'S’inscrire')
  return { to: pagePath(page), label: label?.trim() || fallback }
}
