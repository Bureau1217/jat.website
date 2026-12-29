<template>
  <UiSubsection
    v-if="program?.program"
    :layout="program.program.layout"
    :top="program.program.top"
    :body="program.blocks"
    :aside="program.program.aside"
    :files="program.files"
    :pages="program.pages"
    :program-id="program.id"
    :form-link="program.program.formLink"
    :form-label="program.program.formLabel"
  />
</template>

<script setup lang="ts">
/**
 * Content of a formation (jat.cms `program` page) called by an Accordion
 * sub-section (« Appeler une formation »): its own blocks, files and pages.
 */
const props = defineProps<{
  /** "page://<uuid>" of the formation. */
  uuid: string
}>()

const locale = useLocale()
const id = computed(() => props.uuid.replace(/^page:\/\//, ''))
const { data: program } = await useFetch(() => `/api/programs/${id.value}`, {
  query: { lang: locale },
  key: () => `program:${id.value}:${locale.value}`,
  // Lazy: a page change doesn't wait for the formations of its (closed)
  // accordions, they load once the page is shown. The server still renders
  // them on a first visit.
  lazy: true,
  dedupe: 'defer'
})
</script>
