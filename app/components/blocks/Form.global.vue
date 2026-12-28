<template>
  <FormsForm v-if="definition" :definition="definition" />
</template>

<script setup lang="ts">
import type { FormContent } from '~~/shared/types/forms'
import type { KqlBlock } from '~~/shared/types/kql'

/**
 * « Appeler un formulaire » block: shows the form of a page of
 * « Formulaires et candidatures » (its « Formulaire » block). Not rendered
 * when that page is missing, unpublished or has no form. Self-contained
 * feature — all its files are listed at the top of shared/types/forms.ts.
 */
const props = defineProps<{
  block: KqlBlock<FormContent>
}>()

const { data: definition } = await useFormDefinition(() => props.block.content.form?.[0])
</script>
