<!--app/app.vue-->
<script setup lang="ts">
const { site } = useAppConfig();
const { name, description } = site;

useHead({
  htmlAttrs: { lang: 'vi' },
  link: [
    { rel: 'icon', type: 'image/png', href: '/favicon.png' },
    { rel: 'shortcut icon', href: '/favicon.ico' },
  ],
  titleTemplate: (chunk?: string) => (chunk ? `${chunk} - ${name}` : `${name} - Khám phá Du lịch & Văn hoá Việt Nam`),
});

useSeoMeta({
  description,
  ogType: 'website',
  ogSiteName: name,
  ogLocale: 'vi_VN',
  keywords: `${name}, du lịch Việt Nam, văn hoá Việt Nam, lễ hội, pinterest`,
  viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
});
</script>

<template>
  <div class="min-h-screen flex bg-white text-neutral-900 dark:bg-[#111111] dark:text-neutral-100 transition-colors overflow-x-clip">
    <AppSidebar />
    <div class="flex-1 min-w-0 flex flex-col pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-6">
      <AppHeader />
      <main class="flex-1">
        <NuxtPage />
      </main>
      <AppFooter />
    </div>
    <Notivue v-slot="item">
      <Notification :item="item" :theme="materialTheme" />
    </Notivue>
  </div>
</template>

<style lang="postcss">
.dark {
  @apply bg-[#111111] text-neutral-100;
  color-scheme: dark;
}
.dropdown-enter-active {
  @apply transition duration-200 ease-out;
}
.dropdown-enter-from,
.dropdown-leave-to {
  @apply translate-y-3 opacity-0;
}
.dropdown-enter-to,
.dropdown-leave-from {
  @apply transform opacity-100;
}
.dropdown-leave-active {
  @apply transition duration-150 ease-in;
}
@media (prefers-reduced-motion: reduce) {
  .dropdown-enter-active,
  .dropdown-leave-active {
    transition: none;
  }
}
</style>
