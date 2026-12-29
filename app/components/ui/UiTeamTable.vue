<template>
  <div class="v-ui-team-table">
    <div class="v-ui-team-table__table">
      <div v-if="isTeaching" class="v-ui-team-table__row v-ui-team-table__row--header" aria-hidden="true">
        <span>{{ t('Enseignant·es') }}</span>
        <span>{{ t('Instruments') }}</span>
        <span>{{ t('Ateliers') }}</span>
      </div>

      <component
        :is="hasFiche(member) ? 'details' : 'div'"
        v-for="member in members"
        :key="member.id"
        class="v-ui-team-table__member"
        :data-group="hasFiche(member) ? 'v-ui-team-member' : undefined"
        :open="hasFiche(member) && open ? true : undefined"
      >
        <component :is="hasFiche(member) ? 'summary' : 'div'" class="v-ui-team-table__row" v-on="hasFiche(member) ? { click: toggleDetails } : {}">
          <span class="v-ui-team-table__name">{{ member.title }}</span>
          <span class="v-ui-team-table__lines">
            <span v-for="(line, index) in detailLines(member)" :key="index">{{ line }}</span>
          </span>
          <span class="v-ui-team-table__lines">
            <template v-if="isTeaching">
              <NuxtLink v-for="course in member.courses" :key="course.id" :to="pagePath(course)">{{ course.title }}</NuxtLink>
              <span v-if="!member.courses.length">/</span>
            </template>
            <template v-else>
              <a v-if="member.phone" :href="`tel:${member.phone.replace(/\s/g, '')}`" class="v-ui-team-table__contact">{{ member.phone }}</a>
              <a v-if="member.email" :href="`mailto:${member.email}`" class="v-ui-team-table__contact">{{ member.phone ? member.email : t('contacter') }}</a>
            </template>
          </span>
        </component>

        <div v-if="hasFiche(member)" class="v-ui-team-table__profile">
          <div class="v-ui-team-table__profile-side g-flex g-flex--column g-gap-2xl">
            <div v-if="member.photo" class="v-ui-team-table__photo">
              <UiImage :file="member.photo" cover sizes="(max-width: 900px) 100vw, 25vw" />
            </div>
            <div v-if="isTeaching && member.role" class="g-flex g-flex--column g-gap-xs">
              <h4 class="v-ui-team-table__label">{{ t('Fonction') }}</h4>
              <p class="v-ui-team-table__light">{{ member.role }}</p>
            </div>
            <div v-if="member.phone || member.email" class="g-flex g-flex--column g-gap-xs">
              <h4 class="v-ui-team-table__label">{{ t('Contact') }}</h4>
              <a v-if="member.phone" :href="`tel:${member.phone.replace(/\s/g, '')}`" class="v-ui-team-table__link">{{ member.phone }}</a>
              <a v-if="member.email" :href="`mailto:${member.email}`" class="v-ui-team-table__link">{{ member.email }}</a>
            </div>
            <div v-for="list in profileLists(member.profile)" :key="list.label" class="g-flex g-flex--column g-gap-xs">
              <h4 class="v-ui-team-table__label">{{ t(list.label) }}</h4>
              <UiRichText :html="list.html" class="v-ui-team-table__light" />
            </div>
            <div v-if="links(member).length" class="g-flex g-flex--column g-gap-xs">
              <h4 class="v-ui-team-table__label">{{ t('Liens') }}</h4>
              <ul class="g-flex g-flex--column g-gap-xs">
                <li v-for="link in links(member)" :key="link.url">
                  <a :href="link.url" target="_blank" rel="noopener" class="v-ui-team-table__link">{{ link.label }}</a>
                </li>
              </ul>
            </div>
          </div>

          <div class="v-ui-team-table__profile-main g-flex g-flex--column g-gap-2xl">
            <div v-if="member.profile?.bio" class="g-flex g-flex--column g-gap-xs">
              <h4 class="v-ui-team-table__label">{{ t('Parcours') }}</h4>
              <UiRichText :html="member.profile.bio" wide class="v-ui-team-table__light" />
            </div>
            <iframe
              v-for="video in videos(member.profile)"
              :key="video"
              :src="video"
              class="v-ui-team-table__video"
              :title="t('Vidéo')"
              loading="lazy"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowfullscreen
            />
          </div>

          <button type="button" class="v-ui-team-table__collapse" @click="collapse">{{ t('réduire la fiche') }}</button>
        </div>
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { KqlTeamMember, KqlTeamMemberProfile } from '~~/shared/types/kql'

/**
 * Team members as a table: name · function or instrument · contact or
 * courses. Every member with something more to show opens under its row on
 * click (already open with `open`, on the member's own page): photo,
 * function, contact, and the "Fiche dépliable" fields of jat.cms (parcours,
 * cursus, groupes, collaborations, liens, vidéos). Team block, team pages.
 */
const props = defineProps<{
  members: KqlTeamMember[]
  open?: boolean
}>()

const members = computed(() => props.members)

// Teaching staff (instruments filled in): instrument / courses columns.
const isTeaching = computed(() => members.value.some(member => member.instrument))

function detailLines(member: KqlTeamMember): string[] {
  const text = isTeaching.value ? member.instrument : member.role
  return text ? text.split(/\s*,\s*/) : ['/']
}

/** Something to show beyond the row: the row opens. */
function hasFiche(member: KqlTeamMember): boolean {
  return !!(member.profile || member.photo || member.email || member.phone || member.websiteUrl
    || (isTeaching.value && member.role))
}

function profileLists(profile: KqlTeamMemberProfile | null) {
  if (!profile) return []
  return [
    { label: 'Cursus', html: profile.cursus },
    { label: 'Groupe·s', html: profile.bands },
    { label: 'Collaborations', html: profile.collaborations }
  ].filter((list): list is { label: string, html: string } => !!list.html)
}

// The personal website leads the links, as in the mockup; a « Vidéos »
// address that is not a single video (a YouTube channel…) can't be shown
// in a player: it ends the links instead.
function links(member: KqlTeamMember) {
  const website = member.websiteUrl ? [{ label: member.title, url: member.websiteUrl }] : []
  const otherVideos = (member.profile?.videos ?? [])
    .filter(url => !videoEmbedUrl(url))
    .map(url => ({ label: videoHostLabel(url), url }))
  return [...website, ...(member.profile?.links ?? []), ...otherVideos]
}

function videoHostLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^(www|m)\./, '')
    if (host.includes('youtube') || host === 'youtu.be') return 'YouTube'
    if (host.includes('vimeo')) return 'Vimeo'
    return host
  }
  catch {
    return t('Vidéo')
  }
}

function videos(profile: KqlTeamMemberProfile | null): string[] {
  if (!profile) return []
  return profile.videos.map(videoEmbedUrl).filter((url): url is string => !!url)
}

function collapse(event: MouseEvent) {
  const details = (event.currentTarget as HTMLElement).closest('details')
  if (!details) return
  closeDetails(details)
  // Back up to the member's row while the fiche folds.
  details.querySelector(':scope > summary')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}
</script>

<style lang="scss" scoped>
// Same ¼ / ¾ grid as the Paragraph block: the table sits in the ¾ column.
.v-ui-team-table {
  container-type: inline-size;
}

.v-ui-team-table__table {
  @container (min-width: #{$breakpoint-mobile}) {
    margin-left: calc(25% + var(--spacing-xl) * 0.75);
  }
}

.v-ui-team-table__row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-xl);
  padding-block: var(--spacing-m);
  border-bottom: 1px solid currentColor;
  font-size: 20px;
  line-height: 1.24;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }

  @container (max-width: #{$breakpoint-mobile}) {
    grid-template-columns: 1fr;
    gap: var(--spacing-xxs);
  }

  @media (max-width: $breakpoint-mobile) {
    font-size: 18px;
  }
}

summary.v-ui-team-table__row {
  // Clear of the sticky navigation when scrolled back to (réduire la fiche).
  scroll-margin-top: calc(var(--navigation-menu-height) + var(--anchors-height, 0px));
  cursor: pointer;
}

.v-ui-team-table__row--header,
.v-ui-team-table__name {
  font-weight: 700;
}

.v-ui-team-table__row--header {
  @container (max-width: #{$breakpoint-mobile}) {
    display: none;
  }
}

// Name in bold Rebond; in Gaya on hover and while the fiche is open.
details > summary:hover .v-ui-team-table__name,
details[open] > summary .v-ui-team-table__name {
  font-family: var(--font-accent);
  font-weight: 400;
}

.v-ui-team-table__lines {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xxs);
}

.v-ui-team-table__contact,
.v-ui-team-table__link {
  text-decoration: underline;
}

.v-ui-team-table__profile {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: var(--spacing-xl);
  padding-block: var(--spacing-2xl);
  border-bottom: 1px solid currentColor;

  @container (max-width: #{$breakpoint-mobile}) {
    grid-template-columns: 1fr;
  }
}

.v-ui-team-table__photo {
  aspect-ratio: 292 / 250;
  background: var(--color-surface);
  overflow: hidden;
}

.v-ui-team-table__label {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 20px;
  line-height: 1.24;
}

// Writer HTML: v-html content, hence :deep().
.v-ui-team-table__light :deep(p) {
  margin-bottom: 0;
  font-size: 20px;
  line-height: 1.24;
}

.v-ui-team-table__video {
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
}

// Always last, under both columns, aligned on the right one.
.v-ui-team-table__collapse {
  grid-column: 2;
  justify-self: start;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-family: var(--font-accent);
  font-size: 21px;
  cursor: pointer;

  @container (max-width: #{$breakpoint-mobile}) {
    grid-column: 1;
  }
}
</style>
