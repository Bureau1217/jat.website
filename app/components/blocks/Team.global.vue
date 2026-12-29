<template>
  <UiTeamTable v-if="members.length" :members="members" class="g-block" />
</template>

<script setup lang="ts">
import type { TeamContent } from '~~/shared/types/blocks'
import type { KqlBlock, KqlTeamMember } from '~~/shared/types/kql'

/**
 * Members picked in the block, in that order; otherwise every member of the
 * teams picked, or of every published team when none is picked.
 */
const props = defineProps<{
  block: KqlBlock<TeamContent>
}>()

const { data: teams } = await useTeams()
const members = computed(() => {
  const all = (teams.value ?? []).flatMap(team => team.members)
  const pickedMembers = props.block.content.members ?? []
  if (pickedMembers.length) {
    // Unpublished or deleted members are dropped.
    return pickedMembers
      .map(uuid => all.find(member => member.uuid === uuid))
      .filter((member): member is KqlTeamMember => !!member)
  }

  const pickedTeams = props.block.content.teams ?? []
  return (teams.value ?? [])
    .filter(team => pickedTeams.length === 0 || pickedTeams.includes(team.uuid))
    .flatMap(team => team.members)
})
</script>
