<!--app/app.vue-->
<script setup lang="ts">
const { site } = useAppConfig();
const { name, description } = site;
const { locale, t } = useI18n();

useHead(() => ({
  htmlAttrs: { lang: locale.value === 'en' ? 'en' : 'vi' },
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap' },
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
  <div class="min-h-screen flex bg-white text-[#111111] dark:bg-[#111111] dark:text-neutral-100 transition-colors overflow-x-clip">
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#111111] focus:text-white focus:text-xs focus:font-bold">
      {{ $t('general.skip_to_content') }}
    </a>
    <AppSidebar />
    <div class="flex-1 min-w-0 flex flex-col pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-6">
      <AppHeader />
      <main id="main-content" class="flex-1">
        <NuxtPage :transition="{ name: 'vl-page', mode: 'out-in' }" />
      </main>
      <AppFooter />
    </div>
    <VinaLensAssistant />
    <ClientOnly>
      <AdminInlineTranslator />
    </ClientOnly>
    <Notivue v-slot="item">
      <Notification :item="item" :theme="materialTheme" />
    </Notivue>
  </div>
</template>

<style lang="postcss">
:root {
  --m-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --m-ease-enter: cubic-bezier(0.22, 1, 0.36, 1);
}

html {
  font-family: 'Be Vietnam Pro', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.dark {
  @apply bg-[#111111] text-neutral-100;
  color-scheme: dark;
}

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
  animation: vlHeroEnter 520ms var(--m-ease-enter) both;
}

@media (hover: hover) and (pointer: fine) {
  .vl-card-lift {
    transition: transform 180ms var(--m-ease);
  }
  .vl-card-lift:hover {
    transform: translateY(-2px);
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

/* Smooth agency-style page & tab transitions */
.vl-page-enter-active,
.vl-page-leave-active {
  transition: opacity 240ms var(--m-ease-enter), transform 260ms var(--m-ease-enter);
}
.vl-page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.vl-page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.vl-tab-switch-enter-active,
.vl-tab-switch-leave-active {
  transition: opacity 220ms var(--m-ease-enter), transform 260ms var(--m-ease-enter);
}
.vl-tab-switch-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.99);
}
.vl-tab-switch-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.99);
}

@media (prefers-reduced-motion: reduce) {
  .vl-hero-enter,
  .vl-card-lift,
  .dropdown-enter-active,
  .dropdown-leave-active,
  .vl-page-enter-active,
  .vl-page-leave-active,
  .vl-tab-switch-enter-active,
  .vl-tab-switch-leave-active {
    animation: none;
    transition: none;
    transform: none;
  }
}
</style>
