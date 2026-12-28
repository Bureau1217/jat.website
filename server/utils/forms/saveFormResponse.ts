import { randomBytes } from 'node:crypto'
import type { AnswerRow } from '~~/server/utils/forms/buildResponsesCsv'

// Part of the « Formulaire » feature (files listed in shared/types/forms.ts).

export interface SavedResponse {
  /** Panel page of the response (sign-in needed). */
  panelUrl: string
  /** Panel page of each stored file, by field id, in the order sent. */
  fileUrls: Record<string, string[]>
}

interface KirbyModel {
  data: { id: string, filename?: string }
}

/** The Kirby REST API, with the API user of the KQL requests (server/utils/kql.ts). */
function kirbyApi<T>(path: string, options: { method: 'POST', body: BodyInit | Record<string, unknown> }): Promise<T> {
  const config = useRuntimeConfig()
  const credentials = Buffer.from(`${config.apiAuthEmail}:${config.apiAuthPassword}`).toString('base64')
  return $fetch(`/api/${path}`, {
    baseURL: config.apiUrl,
    method: options.method,
    headers: { Authorization: `Basic ${credentials}` },
    body: options.body
  }) as Promise<T>
}

/** Kirby page ids go into API and Panel paths with « + » for « / ». */
function panelId(id: string): string {
  return id.replaceAll('/', '+')
}

/**
 * Stores a response in the CMS: a draft page (jat.cms `form_response`,
 * never published) under the form's page, with the answers and the files
 * sent. Shown in the « Réponses » tab of the form. Throws when Kirby
 * refuses: the caller then attaches the files to the e-mail instead.
 */
export async function saveFormResponse(response: {
  formPageId: string
  title: string
  email: string | null
  source: string
  rows: AnswerRow[]
  files: Record<string, { filename: string, type: string, content: Buffer }[]>
}): Promise<SavedResponse> {
  const now = new Date()
  // Local time of Tours, as the Panel shows it.
  const parisTime = now.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' })
  const slug = `${parisTime.slice(0, 16).replace(/[^\d]/g, '-')}-${randomBytes(3).toString('hex')}`

  const created = await kirbyApi<KirbyModel>(`pages/${panelId(response.formPageId)}/children`, {
    method: 'POST',
    body: {
      slug,
      template: 'form_response',
      content: {
        title: response.title,
        submitted_at: parisTime,
        email: response.email ?? '',
        source: response.source,
        answers: response.rows
      }
    }
  })

  const { apiUrl } = useRuntimeConfig()
  const pageUrl = `${apiUrl}/panel/pages/${panelId(created.data.id)}`
  const fileUrls: Record<string, string[]> = {}

  for (const [fieldId, list] of Object.entries(response.files)) {
    for (const file of list) {
      const form = new FormData()
      form.append('file', new Blob([new Uint8Array(file.content)], { type: file.type || 'application/octet-stream' }), file.filename)
      form.append('template', 'response_file')
      const uploaded = await kirbyApi<KirbyModel>(`pages/${panelId(created.data.id)}/files`, { method: 'POST', body: form })
      // Kirby may rename the file (lower case, no special characters).
      const filename = uploaded.data.filename ?? file.filename
      ;(fileUrls[fieldId] ??= []).push(`${pageUrl}/files/${encodeURIComponent(filename)}`)
    }
  }

  return { panelUrl: pageUrl, fileUrls }
}
