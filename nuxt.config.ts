// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'Jazz à Tours',
      // Each page builds its complete title itself (usePageSeo.ts): no
      // template on top.
      titleTemplate: '%s',
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', type: 'image/png', href: '/FaviconJAT.png', sizes: '512x512' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
      ]
    }
  },
  css: ['~/assets/scss/_main.scss'],
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          // "as *" keeps every $variable and function globally accessible
          // with its bare name (e.g. $breakpoint-mobile, fluid()) in every
          // component's <style>.
          additionalData: '@use "~/assets/scss/_variables.scss" as *; @use "~/assets/scss/_mixins.scss" as *;'
        }
      }
    }
  },
  // Speed of a page change (measured: 0.8 to 1.4 s per data request).
  // - The server functions run in Frankfurt (fra1), next to the Kirby CMS
  //   at Infomaniak (Switzerland): Vercel's default, Washington (iad1),
  //   meant an Atlantic round trip for every KQL query.
  // - The CMS data answers are kept 60 s by Vercel (ISR, one copy per
  //   language): most clicks no longer wait for Kirby, and a change made in
  //   the Panel shows online within a minute. The newsletter (POST) and the
  //   sitemap (own cache) are not concerned.
  nitro: {
    vercel: {
      functions: { regions: ['fra1'] }
    }
  },
  routeRules: {
    '/api/page': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/page/**': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/nav': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/site-infos': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/events': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/articles': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/teams': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/forms/**': { isr: { expiration: 60, allowQuery: ['lang'] } },
    '/api/programs/**': { isr: { expiration: 60, allowQuery: ['lang'] } }
  },
  runtimeConfig: {
    public: {
      // Canonical public origin (e.g. "https://www.jazzatours.com") for the
      // canonical URLs, Open Graph and the sitemap — NUXT_PUBLIC_SITE_URL.
      // Empty: falls back to the host the request came in on.
      siteUrl: ''
    },
    // Server-only (never sent to the browser) — see server/utils/kql.ts.
    apiUrl: '',
    apiAuthEmail: '',
    apiAuthPassword: '',
    // Newsletter (server/api/newsletter.post.ts): NUXT_MAILCHIMP_API_KEY /
    // NUXT_MAILCHIMP_LIST_ID. Empty: the footer falls back to the form
    // address set in « Informations générales », if any.
    mailchimp: {
      apiKey: '',
      listId: ''
    },
    // « Formulaire » block (server/api/form.post.ts): NUXT_FORMS_RESEND_API_KEY
    // and NUXT_FORMS_FROM (a sender verified at Resend, "Jazz à Tours <…>").
    // Empty in `nuxt dev`: the e-mail is written to .data/forms-outbox/.
    // NUXT_FORMS_SECRET signs the anti-spam token (server/utils/forms/formGuard.ts);
    // empty: derived from the Resend key.
    forms: {
      resendApiKey: '',
      from: '',
      secret: ''
    }
  }
})
