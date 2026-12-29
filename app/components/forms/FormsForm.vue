<template>
  <section v-if="definition.fields.length" class="v-forms-form g-block" :aria-labelledby="showTitle ? titleId : undefined" :aria-label="showTitle ? undefined : definition.title">
    <div class="v-forms-form__layout">
      <div ref="sideColumn" class="v-forms-form__side g-flex g-flex--column g-gap-xl">
        <h2 v-if="showTitle" :id="titleId" class="v-forms-form__title">{{ definition.title }}</h2>
        <UiRichText v-if="definition.intro" :html="definition.intro" class="v-forms-form__intro" />
        <nav v-if="parts.length && availability.open" class="v-forms-form__summary" :aria-label="t('Sommaire')">
          <ol class="g-flex g-flex--column">
            <li v-for="part in parts" :key="part.id" class="v-forms-form__entry">
              <UiDotItem :href="`#${part.id}`" :active="part.id === activeId">{{ part.label }}</UiDotItem>
            </li>
          </ol>
        </nav>
      </div>

      <div class="v-forms-form__body">
        <!-- « Ouverture »: closed, or outside its dates. -->
        <div v-if="!availability.open" class="v-forms-form__closed g-flex g-flex--column g-gap-xs" role="status">
          <p>{{ definition.closedMessage || t('Les candidatures sont fermées pour le moment.') }}</p>
          <p v-if="availability.notYet && definition.opensAt" class="v-forms-form__opening">
            {{ t('Ouverture le') }} {{ formatOpening(definition.opensAt) }}
          </p>
        </div>

        <p v-else-if="status === 'success'" class="v-forms-form__success" role="status">
          {{ definition.successMessage || t('Merci, votre demande a bien été envoyée.') }}
        </p>

        <form v-else ref="form" class="v-forms-form__form" novalidate @submit.prevent="onSubmit">
          <FormsField
            v-for="field in definition.fields"
            :key="field.id"
            :field="field"
            :values="values"
            :errors="errors"
            @update="setValue"
            @files="setFiles"
          />

          <!-- Honeypot: out of sight and out of the tab order; only a robot fills it. -->
          <div class="v-forms-form__trap" aria-hidden="true">
            <label>
              Website
              <input v-model="honeypot" type="text" name="website" tabindex="-1" autocomplete="off">
            </label>
          </div>

          <div class="v-forms-form__actions">
            <UiButton type="submit">{{ sending ? t('Envoi en cours…') : definition.submitLabel || t('Envoyer') }}</UiButton>
            <p v-if="message" class="v-forms-form__status" role="alert">{{ message }}</p>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { FormDefinition } from '~~/shared/types/forms'
import { formIsOpen, formPartId } from '~~/shared/utils/formFields'

/**
 * A form of « Formulaires et candidatures », ready to fill in and send:
 * shown by the Formulaire block (with its name) and on the form's own page
 * (under the page banner, so without). Part of the « Formulaire » feature
 * (files listed in shared/types/forms.ts).
 */
const props = withDefaults(defineProps<{
  definition: FormDefinition
  showTitle?: boolean
}>(), {
  showTitle: true
})

const titleId = useId()

// « Ouverture » of the form, now (the server checks it again when sent).
const availability = computed(() => formIsOpen(props.definition))
const locale = useLocale()

/** "2027-02-01 09:00:00" → "1 février 2027 à 9h00" (English on /en). */
function formatOpening(value: string): string {
  const [date, time] = value.split(' ')
  const [year, month, day] = (date ?? '').split('-').map(Number)
  const [hour, minute] = (time ?? '00:00').split(':')
  const label = new Date(Date.UTC(year!, month! - 1, day!)).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return hour === '00' && minute === '00' ? label : `${label} ${t('à')} ${Number(hour)}h${minute}`
}

// Taller than the screen: follows the page scroll once stuck.
const sideColumn = ref<HTMLElement | null>(null)
useFollowPageScroll(sideColumn)
const form = ref<HTMLFormElement | null>(null)

// Page the form is sent from, named in the e-mail.
const { data: page } = await useCurrentPage()
const pageId = computed(() => page.value?.id ?? '')

const { values, errors, status, sending, message, honeypot, setValue, setFiles, submit } = useFormSubmission(
  () => props.definition.uuid,
  pageId,
  () => props.definition.fields
)

// Summary of the left column: one entry per « Titre de partie » field,
// the dot filled on the part being read (same as the 3-column Sommaire).
const parts = computed(() => props.definition.fields
  .filter(field => field.type === 'heading' && field.label)
  .map(field => ({ id: formPartId(field.id), label: field.label })))

const activeId = ref<string | null>(null)
let observer: IntersectionObserver | null = null

function observeParts(): void {
  observer?.disconnect()
  if (!parts.value.length) return
  activeId.value = parts.value[0]!.id
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) activeId.value = entry.target.id
    }
  }, { rootMargin: '-20% 0px -70% 0px' })
  for (const part of parts.value) {
    const heading = document.getElementById(part.id)
    if (heading) observer.observe(heading)
  }
}

onMounted(observeParts)
watch(parts, () => nextTick(observeParts))
onBeforeUnmount(() => observer?.disconnect())

async function onSubmit(): Promise<void> {
  if (sending.value) return
  await submit()
  if (status.value !== 'invalid') return
  // Puts the focus on the first field in error (the fields are in DOM order).
  await nextTick()
  form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}
</script>

<style lang="scss" scoped>
// Same ¼ title / ¾ content split as the Paragraph block: the form's name
// (and its introduction) on the left, the fields on the right. Stacked on a
// narrow column.
.v-forms-form {
  container-type: inline-size;
}

.v-forms-form__layout {
  display: grid;
  align-items: start;
  gap: var(--spacing-2xl);

  @container (min-width: #{$breakpoint-mobile}) {
    grid-template-columns: 1fr 3fr;
    column-gap: var(--spacing-xl);
  }
}

.v-forms-form__title {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 40px;
  line-height: 1.12;
  letter-spacing: -0.02em;

  @media (max-width: $breakpoint-mobile) {
    font-size: 28px;
  }
}

.v-forms-form__intro {
  font-size: 16px;
}

// The left column follows the scroll on a wide column, under the sticky
// navigation and anchors bar.
.v-forms-form__side {
  @container (min-width: #{$breakpoint-mobile}) {
    position: sticky;
    top: calc(var(--navigation-menu-height) + var(--anchors-height, 0px) + var(--spacing-xl));
    // Taller than the screen (long list): it scrolls on its own, then the page goes on.
    max-height: calc(100svh - var(--navigation-menu-height) - var(--anchors-height, 0px) - var(--spacing-xl) * 2);
    overflow-y: auto;
    // Thin bar in the text color, no track behind it.
    scrollbar-width: thin;
    scrollbar-color: currentColor transparent;

    &::-webkit-scrollbar {
      width: 4px;
    }

    &::-webkit-scrollbar-track {
      background: transparent;
    }

    &::-webkit-scrollbar-thumb {
      border-radius: 2px;
      background: currentColor;
    }
    // Room under the last entry, so it can scroll up into easy view.
    padding-bottom: var(--spacing-4xl);
  }
}

// Same look as the 3-column Sommaire (UiThreeColumns): a thick rule on top,
// a thin one under each entry, ● + Gaya bold on the current part.
.v-forms-form__summary {
  border-top: 3px solid currentColor;
  font-size: 20px;
  line-height: 1.24;

  @container (max-width: 899px) {
    display: none;
  }

  :deep(.v-ui-dot-item) {
    align-items: center;
    gap: var(--spacing-m);
    width: 100%;
  }

  :deep(.v-ui-dot-item__dot) {
    width: 0.95em;
    height: 0.95em;
    margin-top: 0;
    border-width: 2px;
  }

  :deep(.v-ui-dot-item:hover .v-ui-dot-item__label) {
    text-decoration: none;
  }

  :deep(.v-ui-dot-item.is-active) {
    font-family: var(--font-accent);
    font-weight: 700;
  }
}

.v-forms-form__entry {
  padding-block: var(--spacing-s);
  border-bottom: 1px solid currentColor;
}

.v-forms-form__body {
  min-width: 0;
  max-width: 720px;
}

.v-forms-form__form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2xl);
}

.v-forms-form__trap {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.v-forms-form__actions {
  margin-top: var(--spacing-xl);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-m);
}

.v-forms-form__status {
  font-weight: 700;
}

.v-forms-form__closed {
  padding: var(--spacing-xl);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-m);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.24;
}

.v-forms-form__opening {
  font-size: 16px;
  font-weight: 300;
}

.v-forms-form__success {
  padding: var(--spacing-xl);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-m);
  font-weight: 700;
}
</style>
