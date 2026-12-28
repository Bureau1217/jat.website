import type { KqlBlock } from '~~/shared/types/kql'
import type { FormBuilderContent } from '~~/shared/types/forms'

/** Decodes a value that may hold nested blocks (JSON string or array), or null. */
function asBlockList(value: unknown): KqlBlock[] | null {
  let list: unknown = value
  if (typeof value === 'string' && value.startsWith('[')) {
    try {
      list = JSON.parse(value)
    } catch {
      return null
    }
  }
  return Array.isArray(list) && list.every(item => item && typeof item === 'object' && 'type' in item) ? list as KqlBlock[] : null
}

/**
 * The first visible « Formulaire » block (`form-builder`) of a page,
 * wherever it sits: a form lives in a Section, whose body is a blocks field
 * stored as a JSON string.
 */
export function findFormBlock(blocks: KqlBlock[]): KqlBlock<FormBuilderContent> | null {
  for (const block of blocks) {
    if (block.isHidden) continue
    if (block.type === 'form-builder') return block as unknown as KqlBlock<FormBuilderContent>

    for (const value of Object.values(block.content ?? {})) {
      const nested = asBlockList(value)
      const found = nested ? findFormBlock(nested) : null
      if (found) return found
    }
  }
  return null
}

/**
 * Same blocks without the reception address of their « Formulaire » blocks,
 * at any depth: page data goes to the browser, the address stays on the
 * server (only /api/form reads it).
 */
export function withoutFormRecipients<T>(value: T): T {
  if (typeof value === 'string' && value.startsWith('[')) {
    const list = asBlockList(value)
    return (list ? JSON.stringify(withoutFormRecipients(list)) : value) as T
  }
  if (Array.isArray(value)) return value.map(item => withoutFormRecipients(item)) as T
  if (value && typeof value === 'object') {
    const object = value as Record<string, unknown>
    const content = object.content as Record<string, unknown> | undefined
    if (object.type === 'form-builder' && content) {
      const { recipient: _recipient, ...rest } = content
      return { ...object, content: rest } as T
    }
    return Object.fromEntries(Object.entries(object).map(([key, item]) => [key, withoutFormRecipients(item)])) as T
  }
  return value
}
