interface KqlResponse<T> {
  code: number
  result: T
  status: string
}

import { DEFAULT_LOCALE, type Locale } from '~~/shared/utils/locales'

/**
 * POSTs a query to the Kirby KQL endpoint using the server-only
 * credentials from runtimeConfig. Never call this from client code.
 * `locale` picks the content language (Kirby falls back to French for
 * untranslated fields).
 */
export async function kqlFetch<T>(body: Record<string, unknown>, locale?: Locale): Promise<T> {
  // A translation: its blocks follow the French version, only their texts
  // are translated (jat.cms site/plugins/translation-sync, same rule).
  if (locale && locale !== DEFAULT_LOCALE) {
    const [translated, original] = await Promise.all([kqlRequest<T>(body, locale), kqlRequest<T>(body, DEFAULT_LOCALE)])
    return withOriginalBlocks(translated, original) as T
  }
  return kqlRequest<T>(body, locale)
}

async function kqlRequest<T>(body: Record<string, unknown>, locale?: Locale): Promise<T> {
  const config = useRuntimeConfig()
  const credentials = Buffer
    .from(`${config.apiAuthEmail}:${config.apiAuthPassword}`)
    .toString('base64')

  const response = await $fetch<KqlResponse<T>>('/api/query', {
    baseURL: config.apiUrl,
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      ...(locale ? { 'X-Language': locale } : {})
    },
    body
  })

  return response.result
}

/**
 * Block fields that hold text (jat.cms blueprints: text, textarea, writer,
 * list). Keep aligned with the option bureau1217.translation-sync.textKeys
 * in jat.cms site/config/config.php.
 */
const TEXT_KEYS = new Set([
  'address', 'author', 'button_label', 'caps', 'caption', 'closed_message',
  'confirmation_message', 'cta_label', 'form_label', 'form_title', 'group_label',
  'heading', 'help_text', 'intro', 'item_text', 'label', 'options',
  'programs_heading', 'submit_label', 'success_message', 'tag', 'text', 'title'
])

type Block = { id: string, type: string, content: unknown } & Record<string, unknown>

/**
 * The translated query result, where every list of blocks is the French
 * one — same blocks, order and settings — with the texts of the translated
 * block of the same id (French text when left empty). Everything outside
 * blocks stays as Kirby returns it.
 */
function withOriginalBlocks(translated: unknown, original: unknown): unknown {
  if (isBlockList(original)) return mergeBlocks(original, Array.isArray(translated) ? translated : [])
  if (Array.isArray(translated) && Array.isArray(original)) {
    const byId = new Map(original.filter(isRecord).filter(item => typeof item.id === 'string').map(item => [item.id, item]))
    return translated.map((item, index) => withOriginalBlocks(item, isRecord(item) && typeof item.id === 'string' ? byId.get(item.id) : original[index]))
  }
  if (isRecord(translated) && isRecord(original)) {
    return Object.fromEntries(Object.entries(translated).map(([key, value]) => [key, withOriginalBlocks(value, original[key])]))
  }
  return translated
}

function mergeBlocks(original: Block[], translated: unknown[]): Block[] {
  const byId = new Map(translated.filter(isRecord).map(block => [block.id, block]))
  return original.map(block => ({ ...block, content: mergeContent(block.content, byId.get(block.id)?.content) }))
}

function mergeContent(original: unknown, translated: unknown): unknown {
  // Structure items: by position.
  if (Array.isArray(original)) {
    const items = Array.isArray(translated) ? translated : []
    return original.map((item, index) => mergeContent(item, items[index]))
  }
  if (!isRecord(original)) return original
  const other = isRecord(translated) ? translated : {}
  return Object.fromEntries(Object.entries(original).map(([key, value]) => {
    const otherValue = other[key]
    if (TEXT_KEYS.has(key)) {
      const filled = typeof otherValue === 'string' && otherValue.replace(/<[^>]*>/g, '').trim() !== ''
      return [key, filled ? otherValue : value]
    }
    // Nested blocks, as a JSON string or as a list.
    if (typeof value === 'string') {
      const nested = parseJson(value)
      if (isBlockList(nested)) {
        const otherNested = typeof otherValue === 'string' ? parseJson(otherValue) : undefined
        return [key, JSON.stringify(mergeBlocks(nested, Array.isArray(otherNested) ? otherNested : []))]
      }
      return [key, value]
    }
    if (isBlockList(value)) return [key, mergeBlocks(value, Array.isArray(otherValue) ? otherValue : [])]
    // Structures and objects: their texts translated, the rest follows.
    if (isRecord(value) || (Array.isArray(value) && value.some(isRecord))) return [key, mergeContent(value, otherValue)]
    // A setting (fiche, layout, color, toggle…): the French one.
    return [key, value]
  }))
}

function isBlockList(value: unknown): value is Block[] {
  return Array.isArray(value) && value.length > 0
    && value.every(item => isRecord(item) && typeof item.id === 'string' && typeof item.type === 'string' && 'content' in item)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseJson(value: string): unknown {
  if (!/^\s*\[/.test(value)) return undefined
  try {
    return JSON.parse(value)
  }
  catch {
    return undefined
  }
}
