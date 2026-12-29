<template>
  <component
    :is="href ? 'a' : 'button'"
    class="v-ui-dot-item g-inline-flex g-flex--align-start g-gap-s"
    :class="{ 'is-active': active }"
    :href="href"
    :type="href ? undefined : 'button'"
    :aria-current="active && href ? 'location' : undefined"
    :aria-pressed="!href ? active : undefined"
  >
    <span class="v-ui-dot-item__dot" aria-hidden="true" />
    <span class="v-ui-dot-item__label"><slot /></span>
  </component>
</template>

<script setup lang="ts">
/**
 * « ○ libellé » item of the mockup, filled (●) when active. Shared by the
 * anchors bar, the 3-column summary, the Agenda filters and the tabs: a link
 * when `href` is given, a toggle button otherwise.
 */
withDefaults(defineProps<{
  href?: string
  active?: boolean
}>(), {
  href: undefined,
  active: false
})
</script>

<style lang="scss" scoped>
.v-ui-dot-item {
  padding: 0;
  background: none;
  border: none;
  color: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  &:hover .v-ui-dot-item__label {
    text-decoration: underline;
  }
}

.v-ui-dot-item__dot {
  flex-shrink: 0;
  // Same marker as the anchors bar (Anchors.vue).
  width: 16px;
  height: 16px;
  margin-top: 0.1em;
  border: 1px solid currentColor;
  border-radius: 50%;
  transition: background-color 0.2s ease;

  .is-active & {
    background: currentColor;
  }
}
</style>
