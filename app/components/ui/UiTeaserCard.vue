<template>
  <NuxtLink :to="teaser.to" class="v-ui-teaser-card g-flex g-flex--column" :class="compact ? 'v-ui-teaser-card--compact g-gap-s' : 'g-gap-l'">
    <div class="v-ui-teaser-card__media">
      <UiImage v-if="teaser.cover" :file="teaser.cover" cover sizes="(max-width: 900px) 100vw, 33vw" />
    </div>
    <!-- Compact (« Actualités en lien »): the title alone under the image. -->
    <h3 v-if="compact" class="v-ui-teaser-card__title">{{ teaser.title }}</h3>
    <div v-else class="g-flex g-flex--column g-gap-s">
      <p v-if="teaser.categories.length" class="v-ui-teaser-card__categories">
        <span v-for="category in teaser.categories" :key="category"># {{ category }}</span>
      </p>
      <h3 class="v-ui-teaser-card__title">{{ teaser.title }}</h3>
      <p v-if="teaser.date || teaser.schedule" class="v-ui-teaser-card__line g-flex g-flex--justify-between g-gap-m">
        <span>{{ teaser.date }}</span>
        <span v-if="teaser.schedule">{{ teaser.schedule }}</span>
      </p>
      <p v-if="teaser.location" class="v-ui-teaser-card__line">→ {{ teaser.location }}</p>
      <p v-if="teaser.excerpt" class="v-ui-teaser-card__line v-ui-teaser-card__excerpt">{{ teaser.excerpt }}</p>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { Teaser } from '~/utils/teasers'

/**
 * Card of an Agenda event or an Actualités article (grids, "Actualités en
 * lien"). `compact`, for the « Contenus liés » column: image and title only.
 */
defineProps<{
  teaser: Teaser
  compact?: boolean
}>()
</script>

<style lang="scss" scoped>
.v-ui-teaser-card {
  text-decoration: none;

  &:hover .v-ui-teaser-card__title {
    text-decoration: underline;
  }
}

.v-ui-teaser-card__media {
  aspect-ratio: 411 / 300;
  background: var(--color-accent);
  overflow: hidden;
}

.v-ui-teaser-card__categories {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  font-family: var(--font-accent);
  font-style: italic;
  font-size: 20px;
  line-height: 1.2;
}

.v-ui-teaser-card__title {
  font-size: 40px;
  line-height: 1;
  text-transform: uppercase;

  @media (max-width: $breakpoint-mobile) {
    font-size: 32px;
  }
}

.v-ui-teaser-card--compact .v-ui-teaser-card__title {
  font-size: 24px;
}

.v-ui-teaser-card__line {
  font-size: 20px;
  line-height: 1.24;
}

// 3 lines, as in the mockup.
.v-ui-teaser-card__excerpt {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}
</style>
