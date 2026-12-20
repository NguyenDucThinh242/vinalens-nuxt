<!--app/app.vue-->
<script setup lang="ts">
const { site } = useAppConfig();
const { name, description } = site;
const { locale, t } = useI18n();

useHead(() => ({
  htmlAttrs: {
    lang: locale.value === 'en' ? 'en' : 'vi',
    'data-radius': 'round',
  },
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap',
    },
    { rel: 'icon', type: 'image/png', href: '/favicon.png' },
    { rel: 'shortcut icon', href: '/favicon.ico' },
  ],
  titleTemplate: (chunk?: string) => (chunk ? `${chunk} - ${name}` : `${name} - ${t('general.site_tagline')}`),
}));

useSeoMeta({
  description,
  ogType: 'website',
  ogSiteName: name,
  ogLocale: () => (locale.value === 'en' ? 'en_US' : 'vi_VN'),
  keywords: `${name}, du lịch Việt Nam, văn hoá Việt Nam, Vietnam travel, Vietnam culture`,
  viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
});
</script>

<template>
  <div class="min-h-screen flex bg-[#fbfaf7] text-[#181916] dark:bg-[#10120f] dark:text-[#f4f4ef] transition-colors overflow-x-clip selection:bg-[#4e6b38]/20 selection:text-[#181916] dark:selection:bg-[#fbe454]/25 dark:selection:text-white">
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#181916] focus:text-white focus:text-xs focus:font-bold">
      {{ $t('general.skip_to_content') }}
    </a>
    <AppSidebar />
    <div class="flex-1 min-w-0 flex flex-col pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0">
      <AppHeader />
      <main id="main-content" class="flex-1">
        <NuxtPage :transition="{ name: 'vl-page', mode: 'out-in' }" />
      </main>
      <AppFooter />
    </div>
    <VinaLensAssistant />
    <ClientOnly>
      <AdminInlineTranslator />
      <SaveJourneyToast />
    </ClientOnly>
    <Notivue v-slot="item">
      <Notification :item="item" :theme="materialTheme" />
    </Notivue>
  </div>
</template>

<style lang="postcss">
:root {
  --vl-canvas: #fbfaf7;
  --vl-surface: #ffffff;
  --vl-surface-soft: #f3f2ec;
  --vl-ink: #181916;
  --vl-muted: #5e6057;
  --vl-line: rgba(24, 25, 22, 0.08);
  --vl-brand-deep: #233318;
  --vl-action: #4e6b38;
  --vl-accent: #fbe454;
  --font-sans: 'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-editorial: 'Playfair Display', Georgia, serif;
  --m-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --m-ease-enter: cubic-bezier(0.22, 1, 0.36, 1);
  --m-in: 150ms;
  --m-out: 120ms;
  --m-press: 90ms;
}

.dark {
  --vl-canvas: #10120f;
  --vl-surface: #171a16;
  --vl-surface-soft: #20241e;
  --vl-ink: #f4f4ef;
  --vl-muted: #a3a69c;
  --vl-line: rgba(255, 255, 255, 0.09);
  background-color: #10120f;
  color: #f4f4ef;
  color-scheme: dark;
}

html {
  font-family: var(--font-sans);
  background-color: var(--vl-canvas);
  color: var(--vl-ink);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

.vl-editorial {
  font-family: var(--font-editorial);
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Taste Skill 2.5 Hero Entrance */
@keyframes vlHeroEnter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.vl-hero-enter {
  animation: vlHeroEnter 540ms var(--m-ease-enter) both;
}

/* Taste Skill 2.5 Tactile Hover & Press Layer (fine pointer only) */
@media (hover: hover) and (pointer: fine) {
  .vl-card-lift {
    transition:
      transform 180ms var(--m-ease),
      box-shadow 180ms var(--m-ease),
      border-color 180ms var(--m-ease);
  }
  .vl-card-lift:hover {
    transform: translateY(-2px);
  }

  .vl-photo-zoom {
    transition: transform 400ms var(--m-ease);
    will-change: transform;
  }
  .group:hover .vl-photo-zoom,
  .vl-photo-zoom:hover {
    transform: scale(1.028);
    transition-duration: 600ms;
  }

  .vl-btn {
    transition:
      transform var(--m-out) var(--m-ease),
      background-color var(--m-out) var(--m-ease),
      border-color var(--m-out) var(--m-ease),
      color var(--m-out) var(--m-ease),
      box-shadow var(--m-out) var(--m-ease);
  }
  .vl-btn:hover {
    transform: translateY(-1px);
    transition-duration: var(--m-in);
  }
  .vl-btn:active {
    transform: translateY(1px) scale(0.985);
    transition-duration: var(--m-press);
  }

  .vl-arrow {
    display: inline-block;
    transition: transform var(--m-out) var(--m-ease);
  }
  .group:hover .vl-arrow,
  .vl-btn:hover .vl-arrow,
  a:hover > .vl-arrow {
    transform: translateX(3px);
    transition-duration: var(--m-in);
  }
}

.dropdown-enter-active {
  transition: transform 180ms var(--m-ease), opacity 180ms var(--m-ease);
}
.dropdown-enter-from,
.dropdown-leave-to {
  transform: translateY(6px);
  opacity: 0;
}
.dropdown-enter-to,
.dropdown-leave-from {
  transform: translateY(0);
  opacity: 1;
}
.dropdown-leave-active {
  transition: transform 120ms var(--m-ease), opacity 120ms var(--m-ease);
}

/* Smooth page & tab transitions */
.vl-page-enter-active,
.vl-page-leave-active {
  transition: opacity 220ms var(--m-ease-enter), transform 240ms var(--m-ease-enter);
}
.vl-page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.vl-page-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

.vl-tab-switch-enter-active,
.vl-tab-switch-leave-active {
  transition: opacity 200ms var(--m-ease-enter), transform 240ms var(--m-ease-enter);
}
.vl-tab-switch-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.vl-tab-switch-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .vl-hero-enter,
  .vl-card-lift,
  .vl-photo-zoom,
  .vl-btn,
  .vl-arrow,
  .dropdown-enter-active,
  .dropdown-leave-active,
  .vl-page-enter-active,
  .vl-page-leave-active,
  .vl-tab-switch-enter-active,
  .vl-tab-switch-leave-active {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}
</style>
