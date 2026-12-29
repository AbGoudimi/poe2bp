export default defineNuxtConfig({
  compatibilityDate: '2025-12-01',
  devtools: { enabled: false },
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      title: 'Atlas Forge · PoE 2 Endgame Tools',
      htmlAttrs: {lang:'en'},
      meta:[{name:'description',content:'Plan PoE 2 formations, inspect troops, craft Tablets and Waystones, and track returns locally.'}]
    }
  },
  css: ['~/assets/main.css','~/assets/suite.css','~/assets/hub.css'],
  nitro: { prerender: { crawlLinks: false, routes: ['/'] } }
})
