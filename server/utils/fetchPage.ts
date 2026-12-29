import type { Locale } from '~~/shared/utils/locales'
import { withoutFormRecipients } from '~~/server/utils/forms/findFormBlock'
import type { KqlArticleFields, KqlBlock, KqlEventFields, KqlFile, KqlPage, KqlPageChild, KqlProgramFields } from '~~/shared/types/kql'

interface RawChild {
  id: string
  uuid: string
  uri: string
  title: string
  template: string
  description: string | null
  /** Raw blocks (JSON): a formation's summary is its first paragraph. */
  body: string | null
  children?: RawChild[] | null
}

interface RawPage {
  id: string
  uuid: string
  parentTitle: string | null
  children: RawChild[] | null
  status: 'draft' | 'unlisted' | 'listed'
  layout: string | null
  top: KqlBlock[] | null
  aside: KqlBlock[] | null
  formLink: string[] | null
  formLabel: string | null
  uri: string
  title: string
  template: string
  files: KqlFile[]
  blocks: KqlBlock[] | null
  gallery: KqlFile[] | null
  text: string | null
  startDate: string | null
  endDate: string | null
  schedule: string | null
  location: string | null
  categories: string[] | null
  cover: KqlFile | null
  headerFill: string | null
  headerFillReverse: string | null
  subtitle: string | null
  publishedAt: string | null
  heroTitle: string | null
  heroSignature: string | null
  heroFill: string | null
  heroFillReverse: string | null
  heroTextColor: string | null
  anchorsFill: string | null
  anchorsFillReverse: string | null
  anchorsTextColor: string | null
  pageFill: string | null
  pageFillReverse: string | null
  seoTitle: string | null
  seoDescription: string | null
}

/**
 * Same select for every page template: fields absent from a template just
 * come back empty. `body` holds the blocks of `default` pages, `gallery` the
 * "Galerie photos" of `event` pages.
 */
// Listing pages (programs, teams…) show their published children, and
// programs their groups' programs: two levels.
const CHILD_SELECT = {
  id: true,
  uuid: 'page.uuid',
  uri: 'page.uri',
  title: true,
  template: 'page.intendedTemplate',
  description: 'page.description',
  body: 'page.body'
}

const PAGE_SELECT = {
  id: true,
  uuid: 'page.uuid',
  // Null-safe: top-level pages have no parent.
  parentTitle: 'page.parent?.title',
  children: {
    query: 'page.children',
    select: {
      ...CHILD_SELECT,
      children: { query: 'page.children', select: CHILD_SELECT }
    }
  },
  // Found by UUID, a draft would come back too: dropped below.
  status: 'page.status',
  // Formation built like an Accordion sub-section (program template).
  layout: 'page.layout',
  top: { query: 'page.top.toBlocks', select: BLOCK_SELECT },
  aside: { query: 'page.aside.toBlocks', select: BLOCK_SELECT },
  formLink: 'page.form_link.yaml',
  formLabel: 'page.form_label',
  uri: 'page.uri',
  title: true,
  template: 'page.intendedTemplate',
  files: {
    query: 'page.files',
    select: FILE_SELECT
  },
  blocks: {
    query: 'page.body.toBlocks',
    select: BLOCK_SELECT
  },
  gallery: {
    query: 'page.gallery.toFiles',
    select: FILE_SELECT
  },
  text: 'page.text',
  subtitle: 'page.subtitle',
  publishedAt: 'page.published_at.toDate("Y-m-d")',
  headerFill: 'page.header_fill',
  headerFillReverse: 'page.header_fill_reverse',
  heroTitle: 'page.hero_title',
  heroSignature: 'page.hero_signature',
  heroFill: 'page.hero_fill',
  heroFillReverse: 'page.hero_fill_reverse',
  heroTextColor: 'page.hero_text_color',
  anchorsFill: 'page.anchors_fill',
  anchorsFillReverse: 'page.anchors_fill_reverse',
  anchorsTextColor: 'page.anchors_text_color',
  // « Fond de la page » (default template): replaces the theme's page background.
  pageFill: 'page.page_fill',
  pageFillReverse: 'page.page_fill_reverse',
  // « SEO » tab (jat.cms sections/seo.yml), both optional: see
  // app/composables/usePageSeo.ts for the fallbacks.
  seoTitle: 'page.seo_title',
  seoDescription: 'page.seo_description',
  ...EVENT_SELECT
}

/**
 * Fetches a page by its validated id ('' = home page) with every page it
 * references already resolved. Returns null when the page doesn't exist.
 */
export async function fetchPage(id: string, locale: Locale): Promise<KqlPage | null> {
  const raw = await kqlFetch<RawPage | null>({
    query: buildPageQuery(id),
    select: PAGE_SELECT
  }, locale)

  if (!raw || raw.status === 'draft') {
    return null
  }

  // The reception address of a « Formulaire » block never reaches the browser.
  const blocks = withoutFormRecipients(raw.blocks ?? [])

  const event: KqlEventFields | null = raw.template === 'event'
    ? {
        startDate: raw.startDate || null,
        endDate: raw.endDate || null,
        schedule: raw.schedule || null,
        location: raw.location || null,
        categories: raw.categories ?? [],
        cover: raw.cover,
        text: raw.text || null,
        gallery: raw.gallery ?? []
      }
    : null

  const article: KqlArticleFields | null = raw.template === 'article'
    ? {
        subtitle: raw.subtitle || null,
        publishedAt: raw.publishedAt || null,
        categories: raw.categories ?? [],
        cover: raw.cover,
        text: raw.text || null,
        gallery: raw.gallery ?? []
      }
    : null

  const program: KqlProgramFields | null = raw.template === 'program'
    ? {
        layout: raw.layout === 'single' ? 'single' : 'three_columns',
        top: withoutFormRecipients(raw.top ?? []),
        aside: withoutFormRecipients(raw.aside ?? []),
        formLink: raw.formLink?.[0] ?? null,
        formLabel: raw.formLabel || null
      }
    : null

  return {
    id: raw.id,
    uuid: raw.uuid,
    parentTitle: raw.parentTitle || null,
    children: (raw.children ?? []).map(toChild),
    program,
    uri: raw.uri,
    title: raw.title,
    template: raw.template,
    files: raw.files ?? [],
    pages: await fetchPageRefs(locale, blocks, program?.top, program?.aside, program?.formLink),
    blocks,
    event,
    article,
    headerFill: (raw.headerFill || raw.headerFillReverse === 'true')
      ? { fill: raw.headerFill ?? '', reverse: raw.headerFillReverse === 'true' }
      : null,
    pageFill: (raw.pageFill || raw.pageFillReverse === 'true')
      ? { fill: raw.pageFill ?? '', reverse: raw.pageFillReverse === 'true' }
      : null,
    hero: {
      title: raw.heroTitle || null,
      signature: raw.heroSignature || null,
      fill: (raw.heroFill || raw.heroFillReverse === 'true')
        ? { fill: raw.heroFill ?? '', reverse: raw.heroFillReverse === 'true' }
        : null,
      textColor: raw.heroTextColor || null
    },
    anchors: {
      fill: (raw.anchorsFill || raw.anchorsFillReverse === 'true')
        ? { fill: raw.anchorsFill ?? '', reverse: raw.anchorsFillReverse === 'true' }
        : null,
      textColor: raw.anchorsTextColor || null
    },
    seoTitle: raw.seoTitle || null,
    seoDescription: raw.seoDescription || null
  }
}

function toChild(raw: RawChild): KqlPageChild {
  return {
    id: raw.id,
    uuid: raw.uuid,
    uri: raw.uri,
    title: raw.title,
    template: raw.template,
    description: raw.description || firstParagraph(raw.body),
    children: (raw.children ?? []).map(toChild)
  }
}

/**
 * Text of the first paragraph block with text (a formation's summary in
 * the listings), as writer HTML; null when none.
 */
function firstParagraph(body: string | null): string | null {
  if (!body) return null
  try {
    const blocks = JSON.parse(body) as Array<{ type?: string, isHidden?: boolean, content?: { text?: string } }>
    const text = blocks.find(block => block.type === 'paragraph' && !block.isHidden && block.content?.text?.trim())?.content?.text
    return text?.match(/<p>.*?<\/p>/s)?.[0] ?? text ?? null
  } catch {
    return null
  }
}
