import type { FormErrorCode, FormErrors, FormFieldDef, FormSubmitResponse, FormValues } from '~~/shared/types/forms'
import { validateFormValues } from '~~/shared/utils/formFields'

// Part of the « Formulaire » block (files listed in shared/types/forms.ts).

/** Message under a field for an error code, in the language of the page. */
export function formErrorMessage(code: FormErrorCode, field: FormFieldDef): string {
  switch (code) {
    case 'required': return t('Ce champ est obligatoire.')
    case 'fileType': return t('Ce type de fichier n’est pas accepté.')
    case 'fileCount': return t('Un seul fichier est accepté.')
    case 'tooLarge': return t('Les fichiers pèsent plus de 4 Mo au total.')
    default:
      switch (field.type) {
        case 'email': return t('L’adresse e-mail n’est pas valide.')
        case 'phone': return t('Le numéro de téléphone n’est pas valide.')
        case 'url': return t('Le lien n’est pas valide (https://…).')
        case 'birthdate': return t('La date n’est pas valide.')
        case 'address': return t('Vérifiez l’adresse.')
        default: return t('La réponse n’est pas valide.')
      }
  }
}

type SubmissionStatus = 'idle' | 'sending' | 'success' | 'invalid' | 'unavailable' | 'error' | 'rate_limited' | 'closed'

const STATUS_MESSAGES: Partial<Record<SubmissionStatus, string>> = {
  invalid: 'Certains champs ne sont pas valides, vérifiez le formulaire.',
  unavailable: 'L’envoi des formulaires n’est pas disponible pour le moment, écrivez-nous.',
  error: 'Une erreur est survenue, réessayez ou écrivez-nous.',
  rate_limited: 'Trop d’envois, réessayez dans quelques minutes.',
  closed: 'Ce formulaire est fermé.'
}

/**
 * State and submission of one form: the answers, the chosen files, the
 * errors by input, and the multipart POST to /api/form (which reads the
 * form definition from Kirby again and sends the e-mail).
 */
export function useFormSubmission(formId: MaybeRefOrGetter<string>, pageId: MaybeRefOrGetter<string>, fields: MaybeRefOrGetter<FormFieldDef[]>) {
  const locale = useLocale()

  const values = ref<FormValues>({})
  const files = ref<Record<string, File[]>>({})
  const errors = ref<FormErrors>({})
  const status = ref<SubmissionStatus>('idle')
  // Anti-spam (server/utils/forms/formGuard.ts): a signed token asked for
  // when the form appears, and a honeypot hidden from people.
  const honeypot = ref('')
  let token = ''

  async function fetchToken(): Promise<void> {
    try {
      token = (await $fetch<{ token: string }>('/api/form/token')).token
    } catch {
      token = ''
    }
  }

  // Answers kept in this browser while the form is filled in (not the
  // files): a closed tab or a reload doesn't lose a long application.
  const draftKey = computed(() => `jat-form:${toValue(formId)}`)

  function readDraft(): void {
    try {
      const saved = localStorage.getItem(draftKey.value)
      if (saved) values.value = { ...JSON.parse(saved), ...values.value }
    } catch {
      // Private browsing, storage full or turned off: nothing kept.
    }
  }

  function writeDraft(): void {
    try {
      if (Object.keys(values.value).length) localStorage.setItem(draftKey.value, JSON.stringify(values.value))
    } catch {
      // Same: the form still works, only without the draft.
    }
  }

  function clearDraft(): void {
    try {
      localStorage.removeItem(draftKey.value)
    } catch {
      // Nothing to clear.
    }
  }

  onMounted(() => {
    readDraft()
    fetchToken()
  })
  watch(values, writeDraft, { deep: true })

  const sending = computed(() => status.value === 'sending')
  const message = computed(() => {
    const text = STATUS_MESSAGES[status.value]
    return text ? t(text) : ''
  })

  function setValue(key: string, value: string | string[]): void {
    values.value = { ...values.value, [key]: value }
    clearError(key)
  }

  function setFiles(fieldId: string, chosen: File[]): void {
    files.value = { ...files.value, [fieldId]: chosen }
    clearError(fieldId)
  }

  function clearError(key: string): void {
    if (!errors.value[key]) return
    const { [key]: _removed, ...rest } = errors.value
    errors.value = rest
  }

  function fileInfos(): Record<string, { name: string, size: number }[]> {
    return Object.fromEntries(Object.entries(files.value).map(([id, list]) => [id, list.map(file => ({ name: file.name, size: file.size }))]))
  }

  /** Validates, then sends. Returns true when the e-mail went out. */
  async function submit(): Promise<boolean> {
    const list = toValue(fields)
    errors.value = validateFormValues(list, values.value, fileInfos())
    if (Object.keys(errors.value).length) {
      status.value = 'invalid'
      return false
    }

    status.value = 'sending'
    // Without a token the server takes the send for a robot's and drops it:
    // one more try, else an error rather than a silent loss.
    if (!token) await fetchToken()
    if (!token) {
      status.value = 'error'
      return false
    }
    const body = new FormData()
    body.append('values', JSON.stringify(values.value))
    body.append('formId', toValue(formId))
    body.append('pageId', toValue(pageId))
    body.append('website', honeypot.value)
    body.append('token', token)
    for (const [fieldId, chosen] of Object.entries(files.value)) {
      for (const file of chosen) body.append(`file:${fieldId}`, file, file.name)
    }

    try {
      const response = await $fetch<FormSubmitResponse>('/api/form', { method: 'POST', body, query: { lang: locale.value } })
      status.value = response.status === 'success' ? 'success' : response.status
      if (response.status === 'success') clearDraft()
      return response.status === 'success'
    } catch (error) {
      // Validation / not configured / rate limit come back with a status.
      const data = (error as { data?: FormSubmitResponse }).data
      if (data?.errors) errors.value = data.errors
      status.value = data?.status && data.status !== 'success' ? data.status : 'error'
      // A token used up or expired: a new one for the next try.
      fetchToken()
      return false
    }
  }

  function reset(): void {
    clearDraft()
    values.value = {}
    files.value = {}
    errors.value = {}
    status.value = 'idle'
  }

  return { values, files, errors, status, sending, message, honeypot, setValue, setFiles, submit, reset }
}
