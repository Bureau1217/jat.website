<template>
  <UiAsideBox v-if="teachers.length" :title="t('Enseignant·es')">
    <ul class="v-ui-teachers-box g-flex g-flex--column g-gap-s">
      <li v-for="teacher in teachers" :key="teacher.id" class="g-flex g-flex--column g-gap-xxs">
        <NuxtLink :to="pagePath({ uri: teacher.id })" class="v-ui-teachers-box__name">{{ teacher.title }}</NuxtLink>
        <span v-if="teacher.instrument" class="v-ui-teachers-box__instrument">{{ teacher.instrument }}</span>
      </li>
    </ul>
  </UiAsideBox>
</template>

<script setup lang="ts">
/**
 * « Enseignant·es » box of a formation's « Contenus liés » column: the
 * published team members whose « Cours » field holds it (set in each
 * member's fiche), in team order. Each name opens the member's page.
 */
const props = defineProps<{
  /** Kirby id of the formation (jat.cms `program` page). */
  programId: string
}>()

const { data: teams } = await useTeams()
const teachers = computed(() => (teams.value ?? [])
  .flatMap(team => team.members)
  .filter(member => member.courses.some(course => course.id === props.programId)))
</script>

<style lang="scss" scoped>
.v-ui-teachers-box__name {
  color: inherit;
  font-size: 18px;
  font-weight: 600;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.v-ui-teachers-box__instrument {
  font-size: 14px;
}
</style>
