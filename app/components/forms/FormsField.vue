<template>
  <!-- Heading of a part of the form: no answer. -->
  <div v-if="field.type === 'heading'" :id="formPartId(field.id)" class="v-forms-heading">
    <h3 class="v-forms-heading__title">{{ field.label }}</h3>
    <p v-if="field.help" class="v-forms-field__help">{{ field.help }}</p>
  </div>

  <component :is="grouped ? 'fieldset' : 'div'" v-else class="v-forms-field" :aria-describedby="describedby">
    <component :is="grouped ? 'legend' : 'label'" :for="grouped ? undefined : id" class="v-forms-field__label">
      {{ field.label }}<span v-if="!field.required" class="v-forms-field__optional"> ({{ t('facultatif') }})</span>
    </component>
    <p v-if="field.help" :id="`${id}-help`" class="v-forms-field__help">{{ field.help }}</p>

    <input
      v-if="inputType"
      :id="id"
      class="v-forms-field__control"
      :type="inputType"
      :name="field.id"
      :value="text(field.id)"
      :autocomplete="AUTOCOMPLETE[field.type]"
      :maxlength="FORM_TEXT_MAX"
      :max="field.type === 'birthdate' ? today : undefined"
      :min="field.type === 'birthdate' ? '1900-01-01' : undefined"
      :placeholder="field.type === 'url' ? 'https://…' : undefined"
      :required="field.required"
      :aria-invalid="invalid(field.id)"
      :aria-describedby="describedby"
      @input="emit('update', field.id, ($event.target as HTMLInputElement).value)"
    >

    <textarea
      v-else-if="field.type === 'textarea'"
      :id="id"
      class="v-forms-field__control v-forms-field__control--area"
      rows="6"
      :name="field.id"
      :value="text(field.id)"
      :maxlength="FORM_TEXTAREA_MAX"
      :required="field.required"
      :aria-invalid="invalid(field.id)"
      :aria-describedby="describedby"
      @input="emit('update', field.id, ($event.target as HTMLTextAreaElement).value)"
    />

    <div v-else-if="field.type === 'select'" class="v-forms-field__select">
      <select
        :id="id"
        class="v-forms-field__control"
        :name="field.id"
        :value="text(field.id)"
        :required="field.required"
        :aria-invalid="invalid(field.id)"
        :aria-describedby="describedby"
        @change="emit('update', field.id, ($event.target as HTMLSelectElement).value)"
      >
        <option value="">{{ t('Choisir') }}</option>
        <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
      </select>
    </div>

    <FormsMultiSelect
      v-else-if="field.type === 'multiselect'"
      :id="id"
      :options="field.options"
      :model-value="list(field.id)"
      :invalid="!!errors[field.id]"
      :describedby="describedby"
      @update:model-value="emit('update', field.id, $event)"
    />

    <div v-else-if="field.type === 'radio' || field.type === 'checkboxes'" class="v-forms-field__choices">
      <label v-for="option in field.options" :key="option" class="v-forms-field__choice">
        <input
          :type="field.type === 'radio' ? 'radio' : 'checkbox'"
          :name="field.id"
          :value="option"
          :checked="field.type === 'radio' ? text(field.id) === option : list(field.id).includes(option)"
          :aria-invalid="invalid(field.id)"
          @change="onChoice(option, ($event.target as HTMLInputElement).checked)"
        >
        <span>{{ option }}</span>
      </label>
    </div>

    <div v-else-if="field.type === 'slider'" class="v-forms-field__slider">
      <input
        :id="id"
        type="range"
        step="1"
        :min="field.min"
        :max="field.max"
        :name="field.id"
        :value="text(field.id) === '' ? field.min : text(field.id)"
        :style="{ '--progress': `${sliderProgress(field)}%` }"
        :aria-invalid="invalid(field.id)"
        :aria-describedby="describedby"
        :aria-valuetext="text(field.id) === '' ? t('Non renseigné') : undefined"
        @input="emit('update', field.id, ($event.target as HTMLInputElement).value)"
      >
      <div class="v-forms-field__scale" aria-hidden="true">
        <span>{{ field.min }}</span>
        <strong>{{ text(field.id) === '' ? '—' : text(field.id) }}</strong>
        <span>{{ field.max }}</span>
      </div>
    </div>

    <div v-else-if="field.type === 'file'" class="v-forms-field__file">
      <!-- Drop zone: the native input stays (keyboard, screen readers), visually hidden behind the button. -->
      <div
        class="v-forms-field__drop"
        :class="{ 'v-forms-field__drop--over': dragOver }"
        @dragenter.prevent="dragOver = true"
        @dragover.prevent="dragOver = true"
        @dragleave.self="dragOver = false"
        @drop.prevent="onDrop"
      >
        <input
          :id="id"
          type="file"
          class="v-forms-field__file-input g-visually-hidden"
          :name="field.id"
          :accept="fileAccept(field)"
          :multiple="field.multipleFiles"
          :aria-invalid="invalid(field.id)"
          :aria-describedby="describedby"
          @change="onPick"
        >
        <label :for="id" class="v-forms-field__pick">{{ field.multipleFiles ? t('Choisir des fichiers') : t('Choisir un fichier') }}</label>
        <span class="v-forms-field__drop-hint">{{ t('ou glisser-déposer ici') }}</span>
      </div>

      <ul v-if="chosenFiles.length" class="v-forms-field__files">
        <li v-for="(file, index) in chosenFiles" :key="`${file.name}-${index}`" class="v-forms-field__chosen">
          <span class="v-forms-field__file-name">{{ file.name }}</span>
          <span class="v-forms-field__file-size">{{ fileSize(file.size) }}</span>
          <button type="button" class="v-forms-field__remove" :aria-label="`${t('Retirer')} ${file.name}`" @click="removeFile(index)">
            <span aria-hidden="true">×</span>
          </button>
        </li>
      </ul>

      <p class="v-forms-field__constraints">{{ fileExtensions(field).map(extension => extension.toUpperCase()).join(', ') }} · {{ t('4 Mo au maximum') }}</p>
    </div>

    <div v-else-if="field.type === 'name'" class="v-forms-field__row">
      <input
        v-for="part in inputs"
        :key="part.key"
        class="v-forms-field__control"
        type="text"
        :name="part.key"
        :value="text(part.key)"
        :autocomplete="part.part === 'last_name' ? 'family-name' : 'given-name'"
        :maxlength="FORM_TEXT_MAX"
        :placeholder="t(FORM_PART_LABELS[part.part ?? ''] ?? '')"
        :aria-label="`${field.label} — ${t(FORM_PART_LABELS[part.part ?? ''] ?? '')}`"
        :required="field.required"
        :aria-invalid="invalid(part.key)"
        @input="emit('update', part.key, ($event.target as HTMLInputElement).value)"
      >
    </div>

    <div v-else-if="field.type === 'address'" class="v-forms-field__address">
      <input
        v-for="part in inputs"
        :key="part.key"
        class="v-forms-field__control"
        :class="`v-forms-field__control--${part.part}`"
        type="text"
        :name="part.key"
        :value="text(part.key)"
        :autocomplete="ADDRESS_AUTOCOMPLETE[part.part ?? '']"
        :maxlength="FORM_TEXT_MAX"
        :placeholder="t(FORM_PART_LABELS[part.part ?? ''] ?? '')"
        :aria-label="`${field.label} — ${t(FORM_PART_LABELS[part.part ?? ''] ?? '')}`"
        :required="field.required"
        :aria-invalid="invalid(part.key)"
        @input="emit('update', part.key, ($event.target as HTMLInputElement).value)"
      >
    </div>

    <p v-if="message" :id="`${id}-error`" class="v-forms-field__error" role="alert">{{ message }}</p>
  </component>
</template>

<script setup lang="ts">
import type { FormErrors, FormFieldDef, FormFieldType, FormValues } from '~~/shared/types/forms'
import { FORM_PART_LABELS, FORM_TEXTAREA_MAX, FORM_TEXT_MAX, fileAccept, fileExtensions, formInputs, formPartId } from '~~/shared/utils/formFields'

/**
 * One field of the « Formulaire » block, whatever its type. Stateless: the
 * answers live in useFormSubmission(), this only reports changes.
 */
const props = defineProps<{
  field: FormFieldDef
  values: FormValues
  errors: FormErrors
}>()

const emit = defineEmits<{
  update: [key: string, value: string | string[]]
  files: [fieldId: string, files: File[]]
}>()

const INPUT_TYPES: Partial<Record<FormFieldType, string>> = {
  text: 'text',
  email: 'email',
  phone: 'tel',
  url: 'url',
  birthdate: 'date'
}

const AUTOCOMPLETE: Partial<Record<FormFieldType, string>> = {
  email: 'email',
  phone: 'tel',
  birthdate: 'bday'
}

const ADDRESS_AUTOCOMPLETE: Record<string, string> = {
  street: 'street-address',
  postal_code: 'postal-code',
  city: 'address-level2'
}

const id = useId()
const today = new Date().toISOString().slice(0, 10)

const inputType = computed(() => INPUT_TYPES[props.field.type])
const inputs = computed(() => formInputs(props.field))

// Groups of controls (choices, several inputs) are a <fieldset> with a
// <legend>; a single control is labelled by a <label for>.
const grouped = computed(() => ['multiselect', 'radio', 'checkboxes', 'name', 'address'].includes(props.field.type))

const firstError = computed(() => {
  const keys = props.field.type === 'file' ? [props.field.id] : inputs.value.map(input => input.key)
  return keys.map(key => props.errors[key]).find(Boolean)
})

const message = computed(() => firstError.value ? formErrorMessage(firstError.value, props.field) : null)

const describedby = computed(() => [props.field.help ? `${id}-help` : null, message.value ? `${id}-error` : null].filter(Boolean).join(' ') || undefined)

function text(key: string): string {
  const value = props.values[key]
  return typeof value === 'string' ? value : ''
}

function list(key: string): string[] {
  const value = props.values[key]
  return Array.isArray(value) ? value : []
}

/** aria-invalid for an input, `undefined` when fine (the attribute is then left out). */
function invalid(key: string): true | undefined {
  return props.errors[key] ? true : undefined
}

// File field: the chosen files, shown under the drop zone and removable.
const chosenFiles = ref<File[]>([])
const dragOver = ref(false)

function setChosenFiles(files: File[]): void {
  chosenFiles.value = files
  emit('files', props.field.id, files)
}

/** Several files add up; a single-file field keeps the last one. */
function addFiles(files: File[]): void {
  if (!files.length) return
  setChosenFiles(props.field.multipleFiles ? [...chosenFiles.value, ...files] : files.slice(0, 1))
}

function onPick(event: Event): void {
  const input = event.target as HTMLInputElement
  addFiles(Array.from(input.files ?? []))
  // Emptied so the same file can be picked again after removing it.
  input.value = ''
}

function onDrop(event: DragEvent): void {
  dragOver.value = false
  // Only the accepted extensions, as with the file picker.
  const extensions = fileExtensions(props.field)
  addFiles(Array.from(event.dataTransfer?.files ?? [])
    .filter(file => extensions.includes(file.name.split('.').pop()?.toLowerCase() ?? '')))
}

function removeFile(index: number): void {
  setChosenFiles(chosenFiles.value.filter((_, position) => position !== index))
}

function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`
}

/** Share of the slider's track left of the thumb (filled in the accent color), in %. */
function sliderProgress(field: FormFieldDef): number {
  const value = text(field.id) === '' ? field.min : Number(text(field.id))
  return field.max > field.min ? ((value - field.min) / (field.max - field.min)) * 100 : 0
}

function onChoice(option: string, checked: boolean) {
  if (props.field.type === 'radio') {
    emit('update', props.field.id, option)
    return
  }
  // Kept in the order of the options.
  emit('update', props.field.id, props.field.options.filter(item => item === option ? checked : list(props.field.id).includes(item)))
}
</script>

<style lang="scss" scoped>
@use '~/components/forms/control' as *;

.v-forms-field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-s);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

// A part of the form: set well apart from the previous fields. Target of
// the form's summary (FormsForm): lands under the sticky bars.
.v-forms-heading {
  scroll-margin-top: calc(var(--navigation-menu-height) + var(--anchors-height, 0px) + var(--spacing-xl));

  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  margin-top: var(--spacing-3xl);

  &:first-child {
    margin-top: 0;
  }
}

.v-forms-heading__title {
  font-family: var(--font-body);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.2;
}

.v-forms-field__label {
  // A floated <legend> is laid out like any child: same gap to the inputs
  // as a <label> (Nom et prénom, Adresse, choices).
  float: left;
  width: 100%;
  padding: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.28;
}

.v-forms-field__label + .v-forms-field__help {
  margin-top: calc(var(--spacing-xs) - var(--spacing-s));
}

.v-forms-field__optional {
  font-weight: 300;
}

.v-forms-field__help {
  font-size: 14px;
  line-height: 1.28;
  opacity: 0.8;
}

.v-forms-field__control {
  @include v-forms-control;
}

.v-forms-field__control--area {
  border-radius: var(--radius-m);
  resize: vertical;
}

// A native <select>, its arrow redrawn so it follows the text color.
.v-forms-field__select {
  position: relative;

  select {
    appearance: none;
    padding-right: var(--spacing-4xl);
    cursor: pointer;
  }

  &::after {
    content: '';
    position: absolute;
    top: 50%;
    right: var(--spacing-l);
    width: 8px;
    height: 8px;
    border-right: 1px solid var(--color-text);
    border-bottom: 1px solid var(--color-text);
    transform: translateY(-70%) rotate(45deg);
    pointer-events: none;
  }
}

.v-forms-field__choices {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-s);
  padding-top: var(--spacing-xxs);
}

.v-forms-field__choice {
  display: flex;
  align-items: center;
  gap: var(--spacing-s);
  font-weight: 300;
  cursor: pointer;

  input {
    @include v-forms-choice;
  }
}

.v-forms-field__slider {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);

  // Track redrawn without the browser's white fill: a thin outline in the
  // accent color, filled up to the round thumb (--progress, set inline).
  input {
    appearance: none;
    width: 100%;
    height: 20px;
    margin: 0;
    background: transparent;
    cursor: pointer;

    &::-webkit-slider-runnable-track {
      height: 8px;
      border: 1px solid var(--color-accent);
      border-radius: var(--radius-pill);
      background: linear-gradient(to right, var(--color-accent) var(--progress, 0%), transparent var(--progress, 0%));
    }

    &::-moz-range-track {
      height: 8px;
      border: 1px solid var(--color-accent);
      border-radius: var(--radius-pill);
      background: transparent;
    }

    // Firefox draws the filled part natively.
    &::-moz-range-progress {
      height: 8px;
      border-radius: var(--radius-pill);
      background: var(--color-accent);
    }

    &::-webkit-slider-thumb {
      appearance: none;
      width: 20px;
      height: 20px;
      margin-top: -7px;
      border: 0;
      border-radius: 50%;
      background: var(--color-accent);
    }

    &::-moz-range-thumb {
      width: 20px;
      height: 20px;
      border: 0;
      border-radius: 50%;
      background: var(--color-accent);
    }

    &:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 4px;
    }
  }
}

.v-forms-field__scale {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}

.v-forms-field__file {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-s);
}

// Long dashed zone: files can be dropped anywhere in it.
.v-forms-field__drop {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-m);
  min-height: 140px;
  padding: var(--spacing-xl);
  border: 1px dashed var(--color-accent);
  border-radius: var(--radius-m);
  text-align: center;
  transition: background-color 0.15s ease;
}

.v-forms-field__drop--over {
  border-style: solid;
  background: color-mix(in srgb, var(--color-accent) 10%, transparent);
}

.v-forms-field__pick {
  display: inline-flex;
  align-items: center;
  min-height: 50px;
  padding: 12px var(--spacing-l);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-pill);
  font-size: 16px;
  font-weight: 300;
  cursor: pointer;

  &:hover {
    background: color-mix(in srgb, var(--color-accent) 10%, transparent);
  }
}

.v-forms-field__file-input:focus-visible + .v-forms-field__pick {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.v-forms-field__file-input[aria-invalid="true"] + .v-forms-field__pick {
  border-width: 2px;
}

.v-forms-field__drop-hint {
  font-weight: 300;
  opacity: 0.7;
}

.v-forms-field__files {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.v-forms-field__chosen {
  display: flex;
  align-items: center;
  gap: var(--spacing-m);
  padding: var(--spacing-xs) var(--spacing-xs) var(--spacing-xs) var(--spacing-l);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-pill);
}

.v-forms-field__file-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.v-forms-field__file-size {
  flex: none;
  font-size: 14px;
  font-weight: 300;
  opacity: 0.7;
}

.v-forms-field__remove {
  display: grid;
  place-content: center;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: color-mix(in srgb, var(--color-accent) 15%, transparent);
  }
}

// Formats and size limit: small, italic, discreet.
.v-forms-field__constraints {
  margin-top: var(--spacing-xxs);
  font-size: 13px;
  font-style: italic;
  line-height: 1.28;
  opacity: 0.6;
}

.v-forms-field__row,
.v-forms-field__address {
  display: grid;
  gap: var(--spacing-m);
  grid-template-columns: 1fr 1fr;

  @container (max-width: #{$breakpoint-mobile}) {
    grid-template-columns: 1fr;
  }
}

// Street on its own line, then postal code and city.
.v-forms-field__control--street {
  grid-column: 1 / -1;
}

.v-forms-field__error {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.28;
}
</style>
