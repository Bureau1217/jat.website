# Instructions Claude — front Nuxt (jat.website)

Front Nuxt 4 headless du CMS Kirby jat.cms. Conventions reprises de jav.website.

## Stack

- Nuxt 4 + Vue 3 (`<script setup lang="ts">`), TypeScript strict, SCSS (`sass-embedded`).
- Node : version LTS exacte figée dans `.nvmrc` (lisible par nvm, fnm, vfox).
- Règles du studio : Go Live Kit (`go-live-kit/Nuxt/CLAUDE.md`) — prioritaires. `AGENTS.md` est un lien symbolique vers ce fichier : ne modifier que `CLAUDE.md`.
- Dernières versions stables, figées dans `package.json` / `package-lock.json`.
- Pas de framework CSS ni de librairie UI : tokens CSS + classes utilitaires maison.

## Données (KQL)

- Le navigateur n'appelle jamais Kirby directement : uniquement les endpoints `server/api/*`, qui utilisent `kqlFetch()` (`server/utils/kql.ts`) avec les identifiants de `runtimeConfig`.
- Les selects KQL réutilisés vivent dans `server/utils/kqlSelects.ts` (`FILE_SELECT`, `EVENT_SELECT`, `PAGE_REF_SELECT`, `BLOCK_SELECT`). Ne pas les dupliquer.
- Tout id de page interpolé dans une requête KQL passe par `sanitizePageId()`.
- Requêter les pages de données par template (`filterBy("intendedTemplate", …)`), jamais par slug.
- Côté serveur, normaliser les valeurs vides Kirby (`""`) en `null` avant de renvoyer au front.
- Les types de retour sont dans `shared/types/kql.ts` (camelCase) ; le contenu brut des blocks dans `shared/types/blocks.ts` (noms de champs Kirby, snake_case).
- Une source de données partagée = un composable `useXxx()` avec un `key` fixe (dédupliqué par Nuxt).

## Blocks

- Un block jat.cms = un fichier `app/components/blocks/<PascalType>.global.vue` (`related-events` → `RelatedEvents.global.vue`, rendu par `components/blocks.vue`).
- Props d'un block : `block: KqlBlock<XxxContent>`, plus `files?: KqlFile[]` et `pages?: KqlPageRefs` s'il résout des refs. Ajouter le type `XxxContent` dans `shared/types/blocks.ts`.
- Blocks imbriqués : `parseKqlBlocks()` puis `<Blocks :blocks :files :pages />`, dans un conteneur `g-nested`.
- Refs : `resolveKqlFile(s)()` pour `file://`, `resolvePageRefs()` / `resolveKirbyLink()` pour `page://` et champs link, `isKirbyTrue()` pour les toggles.
- Un block sans contenu exploitable ne rend rien (`v-if`), plutôt qu'un élément vide ou un lien mort.
- Si un nouveau block ajoute un champ page à résoudre, rien à faire : `fetchPageRefs()` collecte toutes les `page://` automatiquement. Un nouveau champ de page référencée → l'ajouter à `PAGE_REF_SELECT`.

## Composants et styles

- Préfixes : `The*` (unique dans l'app), `Ui*` (réutilisable, `components/ui/`), `Pages*` (template de page), `Blocks*` (block Kirby).
- Classes BEM préfixées `v-` (composants) : `.v-block-<type>__element--modifier` pour les blocks, `.v-<nom>` pour pages/The*, `.v-ui-<nom>` pour les Ui*, `.v-forms-<nom>` pour les Forms*. Classes globales préfixées `g-`.
- `<style lang="scss" scoped>` ; `:deep()` uniquement pour du HTML injecté (`v-html`).
- SCSS dans `assets/scss/` : `_main.scss` (entrée : variables CSS `:root`, thèmes, imports), `_variables.scss` et `_mixins.scss` (constantes et fonctions Sass, injectées dans chaque composant), `grid.scss`, `typography.scss`, `_font-loading.scss`.
- Mise en page via les utilitaires de `assets/scss/grid.scss` (`g-flex`, `g-flex--column`, `g-gap-*`, `g-gutter-x`, `g-block`, `g-nested`, `g-side-list`) ; le CSS scoped ne garde que le spécifique.
- Couleurs, espacements, rayons : uniquement les variables de `assets/scss/_main.scss` (`--color-*`, `--spacing-*`, `--radius-*`), jamais de valeur en dur répétée.
- Responsive : la mise en page des composants suit leur conteneur, `@container (max-width: #{$breakpoint-mobile})` (Sass n'évalue pas les variables dans `@container` sans `#{}`). Conteneurs : la page (`.v-page`) et chaque liste de blocks (`.v-blocks`). `@media (max-width: $breakpoint-mobile)` seulement pour ce qui dépend de l'écran : la navigation, le pied de page, les templates de page et les tailles de texte (réduites sur mobile quelle que soit la colonne). `rem()` / `fluid(min, max)` (375 → 1440 px) de `_mixins.scss` quand une taille doit suivre l'écran.
- Typo : styles des balises nues et classes de `assets/scss/typography.scss` ; les tailles propres à un composant restent dans son CSS scoped. `noWidows()` (`utils/noWidows.ts`) évite les mots seuls en fin de titre ; `.g-stable-label` pour les libellés qui passent en Gaya au survol sans faire bouger la ligne.
- Bilingue FR / EN : français sans préfixe, anglais sous `/en` (`shared/utils/locales.ts`, `useLocale()`, langue transmise à Kirby par `server/utils/requestLocale.ts`). Textes d'interface : `t('texte français')`, traductions dans `app/utils/t.ts` (entrée manquante = français). Contenus éditoriaux traduits dans le Panel. Sélecteur de langue : `UiLanguageSwitcher`.
- Animations : intro `TheIntroLoader`, fondu entre pages (`utils/pageTransition.ts`, `plugins/pageTransition.ts`, `router.options.ts`).
- Images : toujours `UiImage` (srcset des tailles générées par Kirby, `app/utils/imageAttrs.ts` ↔ `FILE_SELECT`), avec `sizes` = largeur réelle affichée, `eager` pour l'image en haut de page.
- SEO : `usePageSeo(page)` (titre, description, canonical, Open Graph) depuis l'onglet « SEO » du Panel avec des valeurs de repli ; `/sitemap.xml` (`server/routes/sitemap.xml.ts`) ; `NUXT_PUBLIC_SITE_URL` en production.
- Couleurs : couleurs de base `--color-*` = variables Figma ; fonds `--degrade-*` / `--aplat-*` (color styles Figma) peints de bas en haut ; chaque dégradé a sa version « INVERSE » `--<nom>-inverse` (style INVERSE du Figma, sinon stops en miroir), utilisée par « Inverser le dégradé » du Panel via `resolveFill()` (`utils/fills.ts` = select `fields/fill.yml` de jat.cms ; le Panel ne liste pas les INVERSE).
- Thèmes de page (`g-theme--<thème>`, `$page-themes` dans `_main.scss`), déduits de l'URL (`utils/pageTheme.ts`), jamais réglables dans le Panel : texte violet partout, rouge sur l'École ; fond beige, dégradé AGENDA sur Agenda / Actualités. Fonds réglables dans le Panel : header, bandeau et fond de la page (colonne de droite des pages, `pageFill` → `--theme-page-background` dans `app.vue`), sections, barres et citations.
- Accordéon « 3 colonnes » (`UiThreeColumns`) : colonne de gauche = sommaire généré à partir des titres de Paragraphe et des blocks Titre (ancre = id du block), point plein sur le titre en cours de lecture (IntersectionObserver).
- Factoriser dans un `Ui*` dès qu'un rendu apparaît dans deux blocks (ex. `UiGallery`, `UiDotItem`, `UiTitleBar`, `UiThreeColumns`).

## Code

- Noms de variables, fonctions, composants et commentaires en anglais ; textes visibles en français.
- Typer les props (`defineProps<{…}>()`), les retours de fonctions utilitaires et les réponses `useFetch<T>`.
- Commentaires : expliquer le pourquoi (contrainte Kirby, choix de design), pas le quoi.
- Secrets et variables d’environnement uniquement dans `.env` (non versionné) ; `.env.example` liste les variables, sans valeur secrète.

## Vérification avant livraison

- `npm run typecheck` et `npm run build` doivent passer ; `npm audit` avant une mise en production.
- Vérifier le rendu contre le CMS local (`composer start` dans jat.cms).
