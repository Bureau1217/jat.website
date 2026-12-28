import { z } from 'zod'
import {
  FORM_FIELD_TYPES,
  type FormBuilderContent,
  type FormDefinition,
  type FormErrors,
  type FormFieldContent,
  type FormFieldDef,
  type FormFieldType,
  type FormFileKind,
  type FormInputDef,
  type FormValues
} from '../types/forms'

// Shared by the browser (validation while typing) and the server (the
// definition comes from Kirby again, so what a visitor sends is checked
// against the real form, never against what the browser claims).

const PHONE_PATTERN = /^\+?[\d\s().\-/]{6,24}$/
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/

export const FORM_TEXT_MAX = 200
export const FORM_TEXTAREA_MAX = 5000

/**
 * Vercel functions accept 4.5 MB of request body: files travel with the
 * answers up to this size in total. Bigger files (audio…) need a direct
 * upload to a storage, not built yet.
 */
export const FORM_MAX_UPLOAD_BYTES = 4 * 1024 * 1024

const FILE_KIND_EXTENSIONS: Record<FormFileKind, string[]> = {
  pdf: ['pdf'],
  word: ['doc', 'docx'],
  audio: ['mp3', 'wav'],
  image: ['jpg', 'jpeg', 'png'],
  excel: ['xls', 'xlsx']
}

const FILE_KINDS = Object.keys(FILE_KIND_EXTENSIONS) as FormFileKind[]

/** Label of the parts of the composite fields, in French (CSV / e-mail). */
export const FORM_PART_LABELS: Record<string, string> = {
  last_name: 'Nom',
  first_name: 'Prénom',
  street: 'Adresse',
  postal_code: 'Code postal',
  city: 'Ville'
}

const COMPOSITE_PARTS: Partial<Record<FormFieldType, string[]>> = {
  name: ['last_name', 'first_name'],
  address: ['street', 'postal_code', 'city']
}

/** Blocks nested in a block come as a JSON string (see parseKqlBlocks.ts, which lives on the app side). */
function toBlockList(raw: unknown): { id?: string, type?: string, isHidden?: boolean, content?: FormFieldContent }[] {
  let list: unknown = raw
  if (typeof raw === 'string') {
    try {
      list = raw === '' ? [] : JSON.parse(raw)
    } catch {
      return []
    }
  }
  return Array.isArray(list) ? list : []
}

function isTrue(value: unknown): boolean {
  return value === true || value === 'true'
}

function toInt(value: unknown, fallback: number): number {
  const parsed = Number.parseInt(String(value ?? ''), 10)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** Fields of a `form` block: its `form_fields` content, ready to render and validate. */
export function parseFormFields(raw: unknown): FormFieldDef[] {
  const fields: FormFieldDef[] = []

  for (const block of toBlockList(raw)) {
    const type = String(block.type ?? '').replace(/^form-/, '') as FormFieldType
    if (block.isHidden || !block.id || !(FORM_FIELD_TYPES as readonly string[]).includes(type)) continue

    const content = block.content ?? {}
    const min = toInt(content.range_min, 0)
    const max = Math.max(toInt(content.range_max, 10), min + 1)
    const kinds = String(content.file_types ?? '').split(',').map(kind => kind.trim()).filter((kind): kind is FormFileKind => (FILE_KINDS as string[]).includes(kind))

    fields.push({
      id: block.id,
      type,
      label: String(content.label ?? '').trim(),
      help: String(content.help_text ?? '').trim() || null,
      required: isTrue(content.required),
      options: String(content.options ?? '').split('\n').map(option => option.trim()).filter(Boolean),
      min,
      max,
      fileKinds: kinds.length ? kinds : FILE_KINDS,
      multipleFiles: isTrue(content.multiple_files)
    })
  }

  return fields
}

/** Inputs of a field (one, except for the composite ones, and none for a heading). File fields have no value input. */
export function formInputs(field: FormFieldDef): FormInputDef[] {
  if (field.type === 'heading') return []
  const parts = COMPOSITE_PARTS[field.type]
  if (!parts) return [{ key: field.id, label: field.label, part: null }]
  return parts.map(part => ({ key: `${field.id}.${part}`, label: `${field.label} — ${FORM_PART_LABELS[part]}`, part }))
}

/** `accept` attribute of a file input. */
export function fileAccept(field: FormFieldDef): string {
  return field.fileKinds.flatMap(kind => FILE_KIND_EXTENSIONS[kind]).map(extension => `.${extension}`).join(',')
}

/** Extension labels for the help under a file field (« PDF, Word… »). */
export function fileExtensions(field: FormFieldDef): string[] {
  return field.fileKinds.flatMap(kind => FILE_KIND_EXTENSIONS[kind])
}

function asList(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.filter(item => item !== '')
  return value ? [value] : []
}

function isRealDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    && year >= 1900 && date.getTime() <= Date.now()
}

/**
 * Zod schema of one input of a field, once it is filled in (an empty answer
 * is handled before: required or skipped). Same rules in the browser and
 * on the server, which reads the form from Kirby again.
 */
function inputSchema(field: FormFieldDef, input: FormInputDef): z.ZodType {
  const options = field.options.length ? z.enum(field.options as [string, ...string[]]) : z.never()

  switch (field.type) {
    case 'text':
    case 'name': return z.string().max(FORM_TEXT_MAX)
    case 'textarea': return z.string().max(FORM_TEXTAREA_MAX)
    case 'select':
    case 'radio': return options
    case 'multiselect':
    case 'checkboxes': return z.array(options)
    case 'slider': return z.coerce.number().int().min(field.min).max(field.max)
    case 'email': return z.email().max(254)
    case 'phone': return z.string().regex(PHONE_PATTERN)
    case 'url': return z.url({ protocol: /^https?$/ }).max(500)
    case 'birthdate': return z.iso.date().refine(isRealDate)
    case 'address':
      return input.part === 'postal_code' ? z.string().regex(POSTAL_CODE_PATTERN) : z.string().max(FORM_TEXT_MAX)
    default: return z.unknown()
  }
}

/** Why one non-empty value is not acceptable for its field, or null. */
function valueError(field: FormFieldDef, input: FormInputDef, value: string | string[]): 'invalid' | null {
  const list = asList(value)
  const multiple = field.type === 'multiselect' || field.type === 'checkboxes'
  return inputSchema(field, input).safeParse(multiple ? list : list[0]).success ? null : 'invalid'
}

export interface FormFileInfo {
  name: string
  size: number
}

/**
 * Checks the answers (and the chosen files) against the fields. Returns the
 * errors by input key (by field id for files); empty = valid.
 */
export function validateFormValues(
  fields: FormFieldDef[],
  values: FormValues,
  files: Record<string, FormFileInfo[]> = {}
): FormErrors {
  const errors: FormErrors = {}
  let totalBytes = 0

  for (const field of fields) {
    if (field.type === 'file') {
      const chosen = files[field.id] ?? []
      if (field.required && !chosen.length) errors[field.id] = 'required'
      else if (chosen.length > 1 && !field.multipleFiles) errors[field.id] = 'fileCount'
      else if (chosen.some(file => !fileExtensions(field).includes(file.name.split('.').pop()?.toLowerCase() ?? ''))) errors[field.id] = 'fileType'
      totalBytes += chosen.reduce((sum, file) => sum + file.size, 0)
      continue
    }

    for (const input of formInputs(field)) {
      const value = values[input.key]
      const list = asList(value)

      if (!list.length || (field.type !== 'slider' && list.every(item => item.trim() === ''))) {
        // A composite field is as required as its parts.
        if (field.required) errors[input.key] = 'required'
        continue
      }

      const error = valueError(field, input, typeof value === 'string' ? value.trim() : value!)
      if (error) errors[input.key] = error
    }
  }

  // The size limit belongs to the whole upload, shown on the first file field.
  if (totalBytes > FORM_MAX_UPLOAD_BYTES) {
    const first = fields.find(field => field.type === 'file' && (files[field.id]?.length ?? 0) > 0)
    if (first && !errors[first.id]) errors[first.id] = 'tooLarge'
  }

  return errors
}

/** Id of a « Titre de partie » in the page: target of the form's summary (FormsForm). */
export function formPartId(fieldId: string): string {
  return `form-part-${fieldId}`
}

/** What the site shows of a « Formulaire » block: its page names it when the block doesn't. */
export function formDefinition(content: FormBuilderContent, page: { uuid: string, title: string }): FormDefinition {
  return {
    uuid: page.uuid,
    title: content.form_title?.trim() || page.title,
    intro: content.intro || null,
    fields: parseFormFields(content.form_fields),
    submitLabel: content.submit_label || null,
    successMessage: content.success_message || null,
    availability: content.availability === 'closed' || content.availability === 'dates' ? content.availability : 'open',
    opensAt: content.opens_at || null,
    closesAt: content.closes_at || null,
    closedMessage: content.closed_message?.trim() || null
  }
}

/** Now in Tours as "YYYY-MM-DD HH:MM:SS", comparable with Kirby's date fields. */
function toursNow(now: Date): string {
  return now.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' })
}

/**
 * Whether the form takes answers now (« Ouverture »): open, closed, or
 * between its two dates (either one may be left empty). `notYet`: before
 * the opening date, which the closed message then gives.
 */
export function formIsOpen(form: Pick<FormDefinition, 'availability' | 'opensAt' | 'closesAt'>, now = new Date()): { open: boolean, notYet: boolean } {
  if (form.availability === 'closed') return { open: false, notYet: false }
  if (form.availability !== 'dates') return { open: true, notYet: false }
  const current = toursNow(now)
  if (form.opensAt && current < form.opensAt) return { open: false, notYet: true }
  if (form.closesAt && current > form.closesAt) return { open: false, notYet: false }
  return { open: true, notYet: false }
}
