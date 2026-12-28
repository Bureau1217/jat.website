import type { RawBlocks, RawToggle } from './blocks'
import type { KirbyPageRef } from './kql'

/**
 * « Formulaire » feature — every file of it:
 *   jat.cms:      site/blueprints/blocks/form*.yml, fields/blocks_form.yml, pages/forms.yml, pages/form.yml,
 *                 pages/form_response.yml, files/response_file.yml,
 *                 the `forms` section of site.yml, `form: true` in fields/blocks_section.yml
 *   jat.website:  app/components/blocks/Form.global.vue, app/components/blocks/FormBuilder.global.vue, app/components/forms/, app/components/pages/Form.vue,
 *                 app/components/pages/Forms.vue, the `form` / `forms` templates in app/pages/[...slug].vue,
 *                 app/composables/useFormSubmission.ts, app/composables/useFormDefinition.ts,
 *                 shared/types/forms.ts, shared/utils/formFields.ts, server/api/form.post.ts, server/api/form/, server/api/forms/,
 *                 server/utils/forms/, `forms` in nuxt.config.ts (runtimeConfig, routeRules), `zod` in package.json,
 *                 « Formulaires » entries in app/utils/t.ts
 * Delete them all to remove the feature.
 */

/** Raw content of the « Appeler un formulaire » block (jat.cms: blocks/form.yml): the form page it calls. */
export interface FormContent {
  form: KirbyPageRef[]
}

/**
 * Raw content of the « Formulaire » block (jat.cms: blocks/form-builder.yml):
 * the form itself, built in the content of its page. `recipient` is removed
 * before the page reaches the browser (findFormBlock.ts).
 */
export interface FormBuilderContent {
  form_title?: string
  intro?: string
  form_fields: RawBlocks
  recipient?: string
  submit_label?: string
  success_message?: string
  /** « Ouverture »: always open (default), closed, or between two dates. */
  availability?: 'open' | 'dates' | 'closed'
  /** "YYYY-MM-DD HH:MM:SS", Tours time. */
  opens_at?: string
  closes_at?: string
  closed_message?: string
  /** « Accusé de réception »: e-mail to the person (default on). */
  confirmation?: RawToggle
  confirmation_message?: string
}

/**
 * A form as the site shows it: the « Formulaire » block of a page (in
 * « Formulaires et candidatures »), from the page itself or from
 * GET /api/forms/<uuid>. The reception address stays on the server.
 */
export interface FormDefinition {
  /** Kirby UUID of its page, with its "page://" prefix: the form's id when sending. */
  uuid: string
  title: string
  /** Writer HTML, shown next to the fields. */
  intro: string | null
  fields: FormFieldDef[]
  submitLabel: string | null
  successMessage: string | null
  /** « Ouverture » of the block, checked when shown and when sent (formIsOpen). */
  availability: 'open' | 'dates' | 'closed'
  opensAt: string | null
  closesAt: string | null
  closedMessage: string | null
}

export const FORM_FIELD_TYPES = [
  'heading', 'text', 'textarea', 'select', 'multiselect', 'radio', 'checkboxes', 'slider',
  'file', 'url', 'email', 'phone', 'name', 'address', 'birthdate'
] as const

export type FormFieldType = typeof FORM_FIELD_TYPES[number]

/** Kinds of file a « Fichier » field can accept (jat.cms: blocks/form-file.yml). */
export type FormFileKind = 'pdf' | 'word' | 'audio' | 'image' | 'excel'

/** Raw content of a `form-*` field block (names as stored by Kirby). */
export interface FormFieldContent {
  label?: string
  help_text?: string
  required?: RawToggle
  options?: string
  range_min?: string | number
  range_max?: string | number
  file_types?: string
  multiple_files?: RawToggle
}

/** A field of a form, cleaned up from its block (see shared/utils/formFields.ts). */
export interface FormFieldDef {
  /** Id of the Kirby block: stable, used as the key of the answer. */
  id: string
  type: FormFieldType
  label: string
  help: string | null
  required: boolean
  /** Choices of the select / radio / checkbox fields. */
  options: string[]
  /** Slider bounds. */
  min: number
  max: number
  /** File field: accepted kinds of file and whether several files can be sent. */
  fileKinds: FormFileKind[]
  multipleFiles: boolean
}

/** One input of a field: composite fields (name, address) hold several. */
export interface FormInputDef {
  /** `<fieldId>` or `<fieldId>.<part>`: key of the answer. */
  key: string
  /** French label, used by the CSV and the e-mail. */
  label: string
  part: string | null
}

/** Answers by input key: a string, or the chosen options of a multiple field. */
export type FormValues = Record<string, string | string[]>

export type FormErrorCode = 'required' | 'invalid' | 'tooLarge' | 'fileType' | 'fileCount'

export type FormErrors = Record<string, FormErrorCode>

/** Answer of POST /api/form. Only a status (and field errors): the form turns them into messages (t()). */
export interface FormSubmitResponse {
  status: 'success' | 'invalid' | 'unavailable' | 'error' | 'rate_limited' | 'closed'
  errors?: FormErrors
}
