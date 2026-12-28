import type { KqlPage } from '~~/shared/types/kql'

const UUID_PATTERN = /^[a-z0-9]{8,}$/i

/**
 * A formation, course or workshop (jat.cms `program` page) with its content,
 * files and referenced pages, for the Accordion sub-sections that call it.
 */
export default defineEventHandler(async (event): Promise<KqlPage> => {
  const id = getRouterParam(event, 'uuid') ?? ''
  // Interpolated into a KQL query string: letters and digits only.
  if (!UUID_PATTERN.test(id)) throw createError({ statusCode: 404, statusMessage: 'Program not found' })

  const page = await fetchPage(`page://${id}`, requestLocale(event))
  if (!page || page.template !== 'program') throw createError({ statusCode: 404, statusMessage: 'Program not found' })
  return page
})
