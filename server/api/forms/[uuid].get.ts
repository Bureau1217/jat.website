import type { FormDefinition } from '~~/shared/types/forms'
import { formDefinition } from '~~/shared/utils/formFields'
import { fetchFormPage } from '~~/server/utils/forms/fetchFormPage'

/**
 * The form of a page of « Formulaires et candidatures » (its « Formulaire »
 * block), for the « Appeler un formulaire » block of another page. Its
 * reception address is left out: only /api/form reads it, when sending.
 */
export default defineEventHandler(async (event): Promise<FormDefinition> => {
  const page = await fetchFormPage(getRouterParam(event, 'uuid') ?? '', requestLocale(event))
  if (!page) throw createError({ statusCode: 404, statusMessage: 'Form not found' })
  return formDefinition(page.form, page)
})
