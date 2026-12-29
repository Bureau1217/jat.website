// Every image is requested resized by Kirby's thumb generator (2000px wide
// max, aspect ratio kept) instead of its original upload size. `.thumb()`
// is a no-op on non-resizable files (SVG pictograms, PDF documents), so
// FILE_SELECT is safe for every file.
// KQL 4 only accepts presets: w600…w2000 are declared in `thumbs.presets`,
// jat.cms site/config/config.php.
// url600 / url1000 / url1600: smaller versions of the same image, generated
// and cached by Kirby on first request — offered to the browser through
// `srcset` (app/utils/imageAttrs.ts, keep SRCSET_WIDTHS in sync), which then
// downloads only the one that fits the space the image occupies.
export const FILE_SELECT = {
  filename: true,
  url: 'file.thumb("w2000").url',
  url600: 'file.thumb("w600").url',
  url1000: 'file.thumb("w1000").url',
  url1600: 'file.thumb("w1600").url',
  alt: 'file.alt',
  width: 'file.thumb("w2000").width',
  height: 'file.thumb("w2000").height',
  extension: true,
  uuid: 'file.uuid',
  focus: 'file.focus'
}

/** Fields of the `event` template (jat.cms: site/blueprints/pages/event.yml). */
export const EVENT_SELECT = {
  startDate: 'page.start_date.toDate("Y-m-d")',
  endDate: 'page.end_date.toDate("Y-m-d")',
  schedule: 'page.schedule',
  location: 'page.location',
  // Names in the request language (jat.cms translation-sync: translatedChoices).
  categories: 'page.translatedChoices("categories", "categories")',
  cover: {
    query: 'page.cover.toFile',
    select: FILE_SELECT
  },
  // Teaser text of the cards (Agenda, Actualités): plain text, cut by Kirby.
  excerpt: 'page.text.excerpt(180)'
}

/**
 * Select shape of any page referenced from block content — see
 * fetchPageRefs.ts. Template-specific fields are harmless no-ops (null /
 * []) on the other templates.
 */
export const PAGE_REF_SELECT = {
  uuid: 'page.uuid',
  id: true,
  uri: 'page.uri',
  title: true,
  template: 'page.intendedTemplate',
  status: 'page.status',
  // Null-safe: a top-level page (Button to a section) has no parent.
  parentTitle: 'page.parent?.title',
  description: 'page.description',
  ...EVENT_SELECT
}

export const BLOCK_SELECT = {
  id: true,
  type: true,
  isHidden: true,
  content: true
}

/**
 * `id` is expected to already be validated by sanitizePageId.
 * An empty id targets the site's home page.
 */
export function buildPageQuery(id: string): string {
  return id === '' ? 'site.homePage' : `page("${id}")`
}
