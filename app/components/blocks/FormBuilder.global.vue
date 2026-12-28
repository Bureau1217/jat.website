<template>
  <FormsForm v-if="page" :definition="formDefinition(block.content, page)" />
</template>

<script setup lang="ts">
import type { FormBuilderContent } from '~~/shared/types/forms'
import type { KqlBlock } from '~~/shared/types/kql'
import { formDefinition } from '~~/shared/utils/formFields'

/**
 * « Formulaire » block: the form built right in the content of its page
 * (« Formulaires et candidatures »), named after the page unless the block
 * names it. Sent under the page's UUID: the server reads the block again.
 * Part of the « Formulaire » feature.
 */
defineProps<{
  block: KqlBlock<FormBuilderContent>
}>()

const { data: page } = await useCurrentPage()
</script>
