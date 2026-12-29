import type { KirbyFileRef, KirbyPageRef } from './kql'

/**
 * Raw content of each block type, field for field as stored by Kirby
 * (jat.cms: site/blueprints/blocks/*.yml). Kirby stores booleans as
 * "true"/"false" strings and nested blocks fields as JSON strings — read them
 * with isKirbyTrue() / parseKqlBlocks().
 */

/** A nested blocks field: JSON string (or already-decoded array). */
export type RawBlocks = string | unknown[]

/** Kirby toggle value. */
export type RawToggle = 'true' | 'false' | boolean | ''

/** Value of a jat.cms fields/fill select ("" = default of the component). */
export type RawFill = string

/** Bar: colored title bar. Banner: full-screen chapter break. None: no title. */
export type SectionTitleDisplay = 'bar' | 'banner' | 'none'

export interface SectionContent {
  /** Section name, shown in the anchors bar ("" → not listed). */
  heading: string
  /** How its name opens the section ("" on sections saved before the field). */
  title_display?: SectionTitleDisplay | ''
  /** Before title_display: opens the section with a large banner holding its name. */
  show_hero?: RawToggle
  /** Banner fill (empty = page theme). */
  fill?: RawFill
  fill_reverse?: RawToggle
  /** Fill of the title / accordion bars inside the section (empty = page theme). */
  bar_fill?: RawFill
  bar_fill_reverse?: RawToggle
  body: RawBlocks
}

/** Titre block: the level is chosen by the front, editors only type the text. */
export interface HeadingContent {
  text: string
  /** « Affichage »: bar = « Bandeau », banner = « Pleine page » (empty = bar). */
  display?: 'bar' | 'banner' | ''
  fill?: string | null
  fill_reverse?: RawToggle
  /** « Couleur du texte » (empty = the fill's, else the theme's). */
  text_color?: string | null
}

/** "Simple": blocks only · "3 colonnes": Sommaire · blocks · Contenus liés. */
export type AccordionItemLayout = 'single' | 'three_columns'

/** Where a sub-section's content comes from: built in it, one fiche, or a list of fiches. */
export type AccordionItemSource = 'manual' | 'program' | 'catalogue'

/** One "Sous-section" of an Accordion block, each with its own optional theme. */
export interface AccordionItemContent {
  heading: string
  /** Absent on sub-sections saved before it existed: guessed from the other fields. */
  source?: AccordionItemSource
  /** « Appeler une formation »: its content replaces this one's (absent on sub-sections saved before it existed). */
  program?: KirbyPageRef[]
  layout: AccordionItemLayout
  body: RawBlocks
  /** "Contenus liés", only used by the "three_columns" layout. */
  aside: RawBlocks
  /** "Haut de la fiche": full width above the three columns (banner, accroche). */
  top?: RawBlocks
  /** « Bouton vers un formulaire » (Construit ici): above the summary. */
  form_link?: KirbyPageRef[]
  form_label?: string
  /** « Liste de cours »: above the list (accroche, buttons). */
  catalogue_top?: RawBlocks
  /** « Liste de cours »: the groups of courses, each picked in « Formations, cours et ateliers ». */
  catalogue?: Array<{ group_label: string, programs: KirbyPageRef[] }>
  /** « Une liste de fiches »: text shown under every fiche (Inscriptions, Contact…). */
  catalogue_common?: RawBlocks
  /** Bar fill of this sub-section (empty = the section's bars, else page theme). */
  fill?: RawFill
  fill_reverse?: RawToggle
}

export interface AccordionContent {
  items: AccordionItemContent[]
}

/** normal = running text, lead = chapô, highlight = exergue. */
export type ParagraphTextStyle = 'normal' | 'lead' | 'highlight'

export interface ParagraphContent {
  heading: string
  /** Absent on blocks saved before the field existed. */
  text_style?: ParagraphTextStyle
  /** Legacy "Mise en avant" toggle, replaced by text_style: 'highlight'. */
  is_highlighted?: RawToggle
  /** Writer HTML. */
  text: string
  image: KirbyFileRef[]
  /** « Couleur du texte » (empty = the page's). */
  text_color?: string | null
}

export interface ButtonContent {
  button_label: string
  /** Kirby link field: "page://…", "file://…", URL, "mailto:…" or "tel:…". */
  link?: string
  /** Uploaded document (PDF…): takes over the link when filled. Absent on blocks saved before it existed. */
  document?: KirbyFileRef[]
}

export interface TitleBannerContent {
  /** Plain text, one line per line break (Gaya). */
  title: string
  /** Animo capitals line under the title. */
  caps?: string
  /** Animo tag, top right ("[AMP]"). */
  tag?: string
  fill?: RawFill
  fill_reverse?: RawToggle
  text_color?: string
}

export interface NewsContent {
  /** "Afficher les événements passés" (absent on blocks saved before it existed). */
  show_past?: RawToggle
  /** « Fond des barres » of À la une / À venir / Passés (empty = the section's). */
  bar_fill?: string | null
  bar_fill_reverse?: RawToggle
}

export interface TabsContent {
  heading: string
  /** text: writer HTML · programs: "Formations concernées". */
  tabs: Array<{ label: string, text: string, programs: KirbyPageRef[] }>
  programs_heading: string
}

export interface ListColumnsContent {
  /** text: writer HTML, one paragraph per entry. */
  groups: Array<{ heading: string, text: string }>
}

export interface KeyInfoContent {
  /** label + writer HTML, one arrowed line per paragraph. */
  items: Array<{ label: string, text: string }>
}

export interface BenefitsContent {
  heading?: string
  items: Array<{ pictogram: KirbyFileRef[], heading: string }>
}

export interface TeamContent {
  /** Teams to show — every team when empty. */
  teams: KirbyPageRef[]
  /** Members to show, in this order — every member of the teams when empty. Absent on blocks saved before it existed. */
  members?: KirbyPageRef[]
}

export interface MapContent {
  address: string
}

export interface ListContent {
  source: 'manual' | 'programs' | 'team'
  items: Array<{ item_text: string }>
  programs: KirbyPageRef[]
  teams: KirbyPageRef[]
  /** Team source: members listed instead of the teams. Absent on blocks saved before it existed. */
  members?: KirbyPageRef[]
}

export interface QuoteContent {
  /** Inline writer HTML (italic only). */
  text: string
  author: string
  alignment: 'center' | 'right' | 'column'
  /** Turns the quote into a colored band (empty = page background). */
  fill?: RawFill
  fill_reverse?: RawToggle
  /** jat.cms fields/text_color value (empty = automatic for the fill). */
  text_color?: string
}

export interface ImageContent {
  images: KirbyFileRef[]
  is_cover: RawToggle
  caption: string
}

export interface VideoContent {
  /** YouTube / Vimeo page URL. */
  url: string
  caption?: string
}

export interface GalleryContent {
  images: KirbyFileRef[]
}

export interface RelatedProgramsContent {
  programs: KirbyPageRef[]
}

export interface RelatedEventsContent {
  events: KirbyPageRef[]
}

export interface LaureatesContent {
  laureates: Array<{ heading: string, photo: KirbyFileRef[] }>
  /** Kirby object field (call_to_action). */
  cta: { cta_label?: string, cta_link?: string } | null
}

export interface TestimonialContent {
  /** Writer HTML. */
  text: string
  author: string
}
