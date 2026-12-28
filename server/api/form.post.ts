import type { H3Event } from 'h3'
import type { FormFieldDef, FormSubmitResponse, FormValues } from '~~/shared/types/forms'
import { formDefinition, formIsOpen, parseFormFields, validateFormValues } from '~~/shared/utils/formFields'
import { buildAnswerRows, buildResponsesCsv } from '~~/server/utils/forms/buildResponsesCsv'
import { isRateLimited } from '~~/server/utils/forms/formAntiSpam'
import { checkFormGuard } from '~~/server/utils/forms/formGuard'
import { fetchFormPage } from '~~/server/utils/forms/fetchFormPage'
import { saveFormResponse, type SavedResponse } from '~~/server/utils/forms/saveFormResponse'
import { sendFormEmail } from '~~/server/utils/forms/sendFormEmail'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

interface Upload {
  filename: string
  type: string
  data: Buffer
}

function reply(event: H3Event, status: number, body: FormSubmitResponse): FormSubmitResponse {
  setResponseStatus(event, status)
  return body
}

/**
 * Answer of a form (multipart: `values` as JSON, files named
 * `file:<fieldId>`, `token` + `website` for the anti-spam). The fields are
 * read again from the « Formulaire » block of its Kirby page (`formId`: the
 * page UUID) and checked with the same zod rules as the browser, so only
 * what the CMS defines is accepted. Then:
 * 1. the response and its files are stored in the CMS (« Réponses » tab of
 *    the form page);
 * 2. the address set in the form gets an e-mail: answers, CSV, links to the
 *    files (the files themselves only if the CMS could not store them);
 * 3. the person gets an acknowledgement (« Accusé de réception »).
 * `pageId`: the page it was sent from.
 */
export default defineEventHandler(async (event): Promise<FormSubmitResponse> => {
  if (isRateLimited(event)) return reply(event, 429, { status: 'rate_limited' })

  const parts = (await readMultipartFormData(event)) ?? []
  const text = (name: string): string => parts.find(part => part.name === name && !part.filename)?.data.toString('utf8') ?? ''

  // A robot gets the same answer as a person, and nothing is sent.
  const guard = checkFormGuard(text('token'), text('website'))
  if (!guard.ok) {
    console.warn(`[forms] spam filtered: ${guard.reason}`)
    return { status: 'success' }
  }

  const pageId = sanitizePageId(text('pageId'))
  const formId = text('formId')
  let values: FormValues
  try {
    values = JSON.parse(text('values') || '{}')
  } catch {
    return reply(event, 400, { status: 'error' })
  }
  if (pageId === null || !formId || typeof values !== 'object' || values === null) return reply(event, 400, { status: 'error' })

  const page = await fetchFormPage(formId, requestLocale(event))
  const recipient = page?.form.recipient?.trim() ?? ''
  if (!page || !EMAIL_PATTERN.test(recipient)) return reply(event, 404, { status: 'error' })

  // Closed (« Ouverture »): nothing is taken, whatever the browser shows.
  if (!formIsOpen(formDefinition(page.form, page)).open) return reply(event, 403, { status: 'closed' })

  const fields: FormFieldDef[] = parseFormFields(page.form.form_fields)

  const uploads: Record<string, Upload[]> = {}
  for (const part of parts) {
    const match = /^file:(.+)$/.exec(part.name ?? '')
    if (match && part.filename && part.data.length) {
      (uploads[match[1]!] ??= []).push({ filename: part.filename, type: part.type ?? '', data: part.data })
    }
  }
  // Only the file fields of the form take files.
  const fileFieldIds = new Set(fields.filter(field => field.type === 'file').map(field => field.id))
  for (const id of Object.keys(uploads)) if (!fileFieldIds.has(id)) delete uploads[id]

  const errors = validateFormValues(
    fields,
    values,
    Object.fromEntries(Object.entries(uploads).map(([id, list]) => [id, list.map(file => ({ name: file.filename, size: file.data.length }))]))
  )
  if (Object.keys(errors).length) return reply(event, 422, { status: 'invalid', errors })

  // Files are renamed `<field>-<n>-<name>`: no two answers collide, no path from a visitor.
  const filesByField: Record<string, { filename: string, type: string, content: Buffer }[]> = {}
  for (const [id, list] of Object.entries(uploads)) {
    const label = (fields.find(field => field.id === id)?.label ?? 'fichier').replace(/[^\p{L}\d]+/gu, '-').slice(0, 30)
    filesByField[id] = list.map((file, index) => ({
      filename: `${label}-${index + 1}-${file.filename.replace(/[^\w.\-]+/g, '_')}`,
      type: file.type,
      content: file.data
    }))
  }
  const fileNames = Object.fromEntries(Object.entries(filesByField).map(([id, list]) => [id, list.map(item => item.filename)]))

  const title = page.form.form_title?.trim() || page.title.trim() || 'Formulaire'
  const sentAt = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })
  const email = fields
    .filter(field => field.type === 'email')
    .map(field => String(values[field.id] ?? '').trim())
    .find(value => EMAIL_PATTERN.test(value)) ?? null

  // 1. Stored in the CMS. Without it, nothing is lost: the e-mail carries the files.
  let saved: SavedResponse | null = null
  try {
    saved = await saveFormResponse({
      formPageId: page.id,
      title: responseTitle(fields, values, sentAt),
      email,
      source: `/${pageId}`,
      rows: buildAnswerRows(fields, values, fileNames),
      files: filesByField
    })
  } catch (error) {
    console.error('[forms] Response not stored in Kirby, files sent by e-mail:', error)
  }

  // Files as links to the Panel once stored, as names otherwise.
  const rows = buildAnswerRows(fields, values, saved ? saved.fileUrls : fileNames)
  const meta = [
    { label: 'Date d’envoi', value: sentAt },
    { label: 'Formulaire', value: title },
    { label: 'Page', value: `/${pageId}` },
    ...(saved ? [{ label: 'Réponse dans le CMS', value: saved.panelUrl }] : [])
  ]

  // 2. Notification to the address of the form.
  try {
    const sent = await sendFormEmail({
      to: recipient,
      replyTo: email,
      subject: `Nouvelle réponse — ${title}`,
      text: [
        `${title} — réponse reçue le ${sentAt}`,
        '',
        ...rows.map(row => `${row.label} : ${row.value || '—'}`),
        '',
        saved ? `Réponse et fichiers dans le CMS : ${saved.panelUrl}` : 'Les fichiers envoyés sont joints à cet e-mail.',
        'Le fichier CSV joint est prêt à être intégré à la base de données.'
      ].join('\n'),
      attachments: [
        { filename: 'reponse.csv', content: Buffer.from(buildResponsesCsv(meta, rows), 'utf8') },
        ...(saved ? [] : Object.values(filesByField).flat().map(file => ({ filename: file.filename, content: file.content })))
      ]
    })
    if (!sent && !saved) return reply(event, 503, { status: 'unavailable' })
  } catch (error) {
    console.error('[forms] Notification e-mail failed:', error)
    if (!saved) return reply(event, 502, { status: 'error' })
  }

  // 3. Acknowledgement to the person: the form's text and a recap of the answers.
  if (email && page.form.confirmation !== 'false' && page.form.confirmation !== false) {
    const recap = buildAnswerRows(fields, values, fileNames)
    try {
      await sendFormEmail({
        to: email,
        replyTo: recipient,
        subject: `${title} — votre demande a bien été reçue`,
        text: [
          page.form.confirmation_message?.trim() || 'Bonjour,\n\nNous avons bien reçu votre demande et revenons vers vous rapidement.\n\nL’équipe de Jazz à Tours',
          '',
          '—',
          `Récapitulatif (${sentAt})`,
          '',
          ...recap.map(row => `${row.label} : ${row.value || '—'}`)
        ].join('\n'),
        attachments: []
      })
    } catch (error) {
      // The response is in: a failed acknowledgement doesn't fail the send.
      console.error('[forms] Acknowledgement e-mail failed:', error)
    }
  }

  return { status: 'success' }
})

/** Title of the response in the Panel: the person's name when the form asks for it. */
function responseTitle(fields: FormFieldDef[], values: FormValues, sentAt: string): string {
  const name = fields.find(field => field.type === 'name')
  const full = name ? [values[`${name.id}.first_name`], values[`${name.id}.last_name`]].map(part => String(part ?? '').trim()).filter(Boolean).join(' ') : ''
  return full || `Réponse du ${sentAt}`
}
