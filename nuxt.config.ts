// nuxt.config.ts
import pkg from "./package.json";

export default defineNuxtConfig({
  devtools: { enabled: false },

  modules: ["@vueuse/nuxt", "@nuxt/ui", "@nuxt/image", "notivue/nuxt", "@nuxtjs/i18n", "@nuxtjs/supabase"],

  supabase: {
    redirect: true,
    redirectOptions: {
      login: "/login",
      callback: "/confirm",
      include: [
        "/favorites",
        "/favorites/*",
        "/create",
        "/create/*",
        "/manage-posts",
        "/manage-posts/*",
        "/business/onboarding",
        "/settings",
        "/settings/*",
        "/en/favorites",
        "/en/create",
        "/en/manage-posts",
        "/en/business/onboarding",
        "/en/settings",
      ],
      saveRedirectToCookie: true,
    },
    cookieOptions: {
      maxAge: 60 * 60 * 8,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
    types: "~/types/database.types.ts",
  },

  i18n: {
    defaultLocale: "vi",
    strategy: "prefix_except_default",
    langDir: "locales",
    detectBrowserLanguage: false,
    locales: [
      { code: "vi", iso: "vi-VN", file: "vi-VN.json", name: "🇻🇳 Tiếng Việt" },
      { code: "en", iso: "en-GB", file: "en-GB.json", name: "🇬🇧 English" },
    ],
  },

  notivue: {
    position: "top-center",
    limit: 3,
    notifications: { global: { duration: 3000 } },
  },

  css: ["notivue/notification.css", "notivue/animations.css"],

  image: {
    provider: "none",
  },

  runtimeConfig: {
    public: {
      version: pkg.version,
    },
  },

  nitro: {
    preset: "cloudflare_pages",
  },

  compatibilityDate: "2025-01-01",
});
