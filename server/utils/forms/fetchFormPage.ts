import type { Locale } from '~~/shared/utils/locales'
import type { FormBuilderContent } from '~~/shared/types/forms'
import type { KqlBlock } from '~~/shared/types/kql'
import { findFormBlock } from '~~/server/utils/forms/findFormBlock'

// Part of the « Formulaire » feature (files listed in shared/types/forms.ts).

/** A published page and its « Formulaire » block. */
export interface FormPage {
  /** Kirby page id ("formulaires/candidature-…"): where its responses are stored. */
  id: string
  uuid: string
  title: string
  form: FormBuilderContent
}

interface RawPage {
  id: string
  uuid: string
  title: string
  status: 'draft' | 'unlisted' | 'listed'
  blocks: KqlBlock[] | null
}

const UUID_PATTERN = /^[a-z0-9]{8,}$/i

/**
 * The published page with this UUID (with or without "page://") and the
 * first « Formulaire » block of its content, or null: unknown uuid, draft,
 * or no form in it.
 */
export async function fetchFormPage(uuid: string, locale: Locale): Promise<FormPage | null> {
  const id = uuid.replace(/^page:\/\//, '')
  // Interpolated into a KQL query string: letters and digits only.
  if (!UUID_PATTERN.test(id)) return null

  const page = await kqlFetch<RawPage | null>({
    query: `page("page://${id}")`,
    select: {
      id: true,
      uuid: 'page.uuid',
      title: true,
      status: 'page.status',
      blocks: { query: 'page.body.toBlocks', select: BLOCK_SELECT }
    }
  }, locale)

  if (!page || page.status === 'draft') return null
  const block = findFormBlock(page.blocks ?? [])
  return block ? { id: page.id, uuid: page.uuid, title: page.title, form: block.content } : null
}
