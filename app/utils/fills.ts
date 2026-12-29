import type { RawToggle } from '~~/shared/types/blocks'

/**
 * Named fills of jat.cms (fields/fill.yml, fields/fill_reverse.yml) and text
 * colors (fields/text_color.yml) → CSS. Keep FILLS / TEXT_COLORS aligned
 * with those blueprints and with the variables of assets/main.scss.
 */
const FILLS = [
  'degrade-se-former-formations-pro',
  'degrade-se-former-diplomantes',
  'degrade-se-former-tarifs',
  'degrade-se-former-cours-loisirs',
  'degrade-se-former-stages-inverse',
  'degrade-concerts-projets',
  'degrade-concerts-projets-pedago',
  'degrade-concerts-pedago',
  'degrade-concerts-bouton',
  'degrade-espace-etudiant',
  'degrade-espace-enseignant',
  'degrade-espace-presse',
  'degrade-espace-alumni',
  'degrade-ecole',
  'degrade-accueil',
  'degrade-agenda',
  'aplat-accueil',
  'aplat-ecole',
  'aplat-se-former',
  'aplat-concerts-projets',
  'aplat-espaces',
  'aplat-footer'
] as const

export type Fill = typeof FILLS[number]

const TEXT_COLORS = [
  'se-former', 'accueil', 'ecole', 'ecole-texte', 'concerts-projets', 'espaces', 'footer', 'background',
  'secondaire-1', 'secondaire-2', 'secondaire-3', 'secondaire-4', 'secondaire-5',
  'secondaire-6', 'secondaire-7', 'secondaire-8', 'secondaire-9'
] as const

export type TextColor = typeof TEXT_COLORS[number]

/**
 * Text color that reads on each fill when the editor leaves "Couleur du
 * texte" on automatic — the pairs used by the mockup.
 */
const TEXT_ON_FILL: Record<Fill, TextColor> = {
  'degrade-se-former-formations-pro': 'secondaire-2',
  'degrade-se-former-diplomantes': 'secondaire-2',
  'degrade-se-former-tarifs': 'se-former',
  'degrade-se-former-cours-loisirs': 'secondaire-2',
  'degrade-se-former-stages-inverse': 'se-former',
  'degrade-concerts-projets': 'se-former',
  'degrade-concerts-projets-pedago': 'se-former',
  'degrade-concerts-pedago': 'se-former',
  'degrade-concerts-bouton': 'se-former',
  'degrade-espace-etudiant': 'secondaire-3',
  'degrade-espace-enseignant': 'secondaire-3',
  'degrade-espace-presse': 'secondaire-3',
  'degrade-espace-alumni': 'espaces',
  'degrade-ecole': 'secondaire-1',
  'degrade-accueil': 'espaces',
  'degrade-agenda': 'se-former',
  'aplat-accueil': 'secondaire-5',
  'aplat-ecole': 'secondaire-1',
  'aplat-se-former': 'secondaire-2',
  'aplat-concerts-projets': 'se-former',
  'aplat-espaces': 'background',
  'aplat-footer': 'background'
}

function isFill(value: string | null | undefined): value is Fill {
  return !!value && (FILLS as readonly string[]).includes(value)
}

function isTextColor(value: string | null | undefined): value is TextColor {
  return !!value && (TEXT_COLORS as readonly string[]).includes(value)
}

/**
 * Theme gradient a fill falls back on (see --theme-*-inverse in main.scss):
 * the section banners / page hero, the title and accordion bars, the
 * navigation.
 */
export type ThemeLayer = 'gradient' | 'bar-gradient' | 'header-gradient'

export interface ThemeFallback {
  layer: ThemeLayer
  /** Page theme, when the element sits outside its `.g-theme--*` (navigation). */
  theme?: string
}

export interface ResolvedFill {
  background: string
  color: string
}

/**
 * CSS background + text color of a fill, or null when the field is empty
 * (the component then falls back on its default, usually the page theme).
 * Gradients are drawn bottom → top; "Inverser le dégradé" swaps in their
 * INVERSE version. With no fill picked, "Inverser le dégradé" inverts the
 * theme's gradient the element would show (`fallback`: which one).
 */
export function resolveFill(
  fill: string | null | undefined,
  reverse?: RawToggle | null,
  textColor?: string | null,
  fallback?: ThemeFallback
): ResolvedFill | null {
  if (!isFill(fill)) {
    if (!fallback || !isKirbyTrue(reverse ?? undefined)) return null
    const prefix = fallback.theme ? `--theme-${fallback.theme}-` : '--theme-'
    const text = fallback.layer === 'header-gradient' ? 'header-text' : 'text'
    return {
      background: `var(${prefix}${fallback.layer}-inverse)`,
      color: isTextColor(textColor) ? `var(--color-${textColor})` : `var(${prefix}${text})`
    }
  }
  const isReversed = isKirbyTrue(reverse ?? undefined)
  // A flat color as a one-color gradient: an image, so it stays valid as a
  // layer of a multi-layer background (the navigation stacks it over the
  // page color) — a bare color there drops the whole declaration.
  // « Inverser le dégradé » uses the fill's INVERSE version (--<fill>-inverse
  // in main.scss: the Figma INVERSE style, else the stops mirrored), never
  // a flipped direction — some INVERSE styles move the stops too.
  const background = fill.startsWith('aplat-')
    ? `linear-gradient(var(--${fill}), var(--${fill}))`
    : `linear-gradient(to top, var(--${fill}${isReversed ? '-inverse' : ''}))`
  const color = `var(--color-${isTextColor(textColor) ? textColor : TEXT_ON_FILL[fill]})`
  return { background, color }
}

/**
 * The same, as the two CSS variables a component reads (`--<name>-fill`,
 * `--<name>-text`), so nested elements inherit them.
 */
export function fillVariables(name: string, fill: ResolvedFill | null): Record<string, string> | undefined {
  if (!fill) return undefined
  return { [`--${name}-fill`]: fill.background, [`--${name}-text`]: fill.color }
}

/**
 * Background and text color of an element whose fill and text color are
 * both picked in the Panel, each one optional (empty = the theme's, left
 * to the CSS): the text color alone works on the theme's fill too.
 */
export function fillAndText(
  fill: { fill: string, reverse: boolean } | null | undefined,
  textColor: string | null | undefined,
  fallback?: ThemeFallback
): { background?: string, color?: string } {
  const resolved = fill ? resolveFill(fill.fill, fill.reverse, textColor, fallback) : null
  return {
    ...(resolved ? { background: resolved.background, color: resolved.color } : {}),
    ...(isTextColor(textColor) ? { color: `var(--color-${textColor})` } : {})
  }
}
