import type { FormFieldDef, FormValues } from '~~/shared/types/forms'
import { formInputs } from '~~/shared/utils/formFields'

/**
 * Semicolon-separated: French Excel opens it in columns on a double click.
 * To switch to commas, change only this constant.
 */
const DELIMITER = ';'
const UTF8_BOM = '﻿'

/** Quotes a cell, and defuses spreadsheet formulas (a cell starting with = + - @). */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** What a visitor answered to an input, as one line of text. */
export function answerText(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value.join(' | ') : value ?? '').replace(/\r?\n/g, ' ').trim()
}

export interface AnswerRow {
  label: string
  value: string
}

/** Label / answer pairs in the order of the form, file fields showing their file names. */
export function buildAnswerRows(fields: FormFieldDef[], values: FormValues, fileNames: Record<string, string[]>): AnswerRow[] {
  return fields.flatMap((field) => {
    if (field.type === 'file') return [{ label: field.label, value: (fileNames[field.id] ?? []).join(' | ') }]
    return formInputs(field).map(input => ({ label: input.label, value: answerText(values[input.key]) }))
  })
}

/**
 * One response as a CSV file ready for a database import: UTF-8 with BOM
 * (accents survive Excel), a header line and one line per response.
 */
export function buildResponsesCsv(meta: AnswerRow[], rows: AnswerRow[]): string {
  const all = [...meta, ...rows]
  return UTF8_BOM
    + [all.map(item => cell(item.label)), all.map(item => cell(item.value))]
      .map(line => line.join(DELIMITER))
      .join('\r\n')
    + '\r\n'
}
