import type { SectionContent } from '~~/shared/types/blocks'
import type { KqlBlock } from '~~/shared/types/kql'

export interface SectionAnchor {
  /** Id of the <section> element: its name as a slug (sectionAnchorId). */
  id: string
  label: string
}

/**
 * Anchors of the top-level Section blocks of a page, in page order, labelled
 * with the section name editors give in the Panel. An unnamed section is
 * left out.
 */
export function sectionAnchors(blocks: KqlBlock[] | undefined): SectionAnchor[] {
  return (blocks ?? [])
    .filter(block => block.type === 'section' && !block.isHidden)
    .map((block) => {
      const section = block as unknown as KqlBlock<SectionContent>
      return { id: sectionAnchorId(section), label: section.content.heading?.trim() ?? '' }
    })
    .filter(anchor => anchor.label !== '')
}

/**
 * Readable anchor of a section, from its name: « Concerts & projets » →
 * "concerts-projets" (/page#concerts-projets). Falls back to the block id
 * for a name with no letter or digit.
 */
export function sectionAnchorId(section: KqlBlock<SectionContent>): string {
  return slugify(section.content.heading ?? '') || section.id
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
