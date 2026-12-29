<template>
  <details ref="root" class="v-forms-multiselect">
    <summary :id="id" class="v-forms-multiselect__summary" :aria-invalid="invalid || undefined" :aria-describedby="describedby">
      {{ summary }}
    </summary>
    <div class="v-forms-multiselect__panel">
      <label v-for="option in options" :key="option" class="v-forms-multiselect__option">
        <input
          type="checkbox"
          :value="option"
          :checked="modelValue.includes(option)"
          @change="toggle(option, ($event.target as HTMLInputElement).checked)"
        >
        <span>{{ option }}</span>
      </label>
    </div>
  </details>
</template>

<script setup lang="ts">
/** « Liste déroulante (plusieurs choix) »: a dropdown of checkboxes. Part of the « Formulaire » block (see shared/types/forms.ts). */
const props = defineProps<{
  id: string
  options: string[]
  modelValue: string[]
  invalid?: boolean
  describedby?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const root = ref<HTMLDetailsElement | null>(null)

const summary = computed(() => props.modelValue.length ? props.modelValue.join(', ') : t('Choisir'))

function toggle(option: string, checked: boolean) {
  // Kept in the order of the options, not of the clicks.
  const next = props.options.filter(item => item === option ? checked : props.modelValue.includes(item))
  emit('update:modelValue', next)
}

// A native <details> stays open until its summary is clicked again: it also
// closes on a click elsewhere or on Escape, like a dropdown.
function close(event: Event) {
  const details = root.value
  if (!details?.open) return
  if (event instanceof KeyboardEvent ? event.key === 'Escape' : !details.contains(event.target as Node)) details.open = false
}

onMounted(() => {
  document.addEventListener('click', close)
  document.addEventListener('keydown', close)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', close)
  document.removeEventListener('keydown', close)
})
</script>

<style lang="scss" scoped>
@use '~/components/forms/control' as *;

.v-forms-multiselect {
  position: relative;
}

.v-forms-multiselect__summary {
  @include v-forms-control;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-m);
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }

  // Arrow, turned up while the list is open.
  &::after {
    content: '';
    flex: none;
    width: 8px;
    height: 8px;
    border-right: 1px solid currentColor;
    border-bottom: 1px solid currentColor;
    transform: translateY(-2px) rotate(45deg);
  }
}

.v-forms-multiselect[open] .v-forms-multiselect__summary::after {
  transform: translateY(2px) rotate(-135deg);
}

.v-forms-multiselect__panel {
  position: absolute;
  z-index: 2;
  inset-inline: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-s);
  max-height: 320px;
  margin-top: var(--spacing-xs);
  padding: var(--spacing-m) var(--spacing-l);
  overflow-y: auto;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-m);
  background: var(--color-background);
}

.v-forms-multiselect__option {
  display: flex;
  align-items: center;
  gap: var(--spacing-s);
  cursor: pointer;

  input {
    @include v-forms-choice;
  }
}
</style>
