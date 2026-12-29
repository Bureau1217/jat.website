<template>
  <div v-if="href" class="v-block-button g-block">
    <UiButton :to="href" :new-tab="!!downloadUrl" @click="download">{{ block.content.button_label }}</UiButton>
  </div>
</template>

<script setup lang="ts">
import type { ButtonContent } from '~~/shared/types/blocks'
import type { KqlBlock, KqlFile, KqlPageRefs } from '~~/shared/types/kql'

const props = defineProps<{
  block: KqlBlock<ButtonContent>
  files?: KqlFile[]
  pages?: KqlPageRefs
}>()

// The uploaded document, when there is one, takes over the link field
// (page://, file://, https://, mailto: or tel:).
const file = computed(() => {
  if (props.block.content.document?.length) return resolveKqlFile(props.block.content.document, props.files)
  const link = props.block.content.link
  return link?.startsWith('file://') ? resolveKqlFile([link], props.files) : null
})

// Not rendered at all when the target is missing (unpublished page, deleted
// document) rather than as a dead button.
const href = computed(() => file.value?.url ?? resolveKirbyLink(props.block.content.link, props.pages, props.files))

// A document opens in a new tab and is saved on the computer at the same
// time: the CMS route /download/<uuid> (jat.cms plugin document-download)
// answers with « Content-Disposition: attachment ». The `download`
// attribute alone does nothing on another domain's file.
const downloadUrl = computed(() => {
  if (!file.value) return null
  return `${new URL(file.value.url).origin}/download/${file.value.uuid.replace('file://', '')}`
})

function download() {
  if (!downloadUrl.value) return
  const link = document.createElement('a')
  link.href = downloadUrl.value
  link.click()
}
</script>

<style lang="scss" scoped>
// Several buttons in a row (e.g. Se former, Candidatures): one tight list,
// not one block spacing between each.
:global(.v-block-button:has(+ .v-block-button)) {
  padding-bottom: calc(var(--spacing-s) / 2);
}

:global(.v-block-button + .v-block-button) {
  padding-top: calc(var(--spacing-s) / 2);
}
</style>
