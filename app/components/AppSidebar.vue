<!--app/components/AppSidebar.vue-->
<script setup lang="ts">
const localePath = useLocalePath();
const switchLocalePath = useSwitchLocalePath();
const router = useRouter();
const route = useRoute();
const colorMode = useColorMode();
const { locale, setLocale } = useI18n();
const { wishlist } = useWishlist();
const { isBusiness, isTraveler } = useAccountRole();

const isDark = computed(() => colorMode.value === 'dark');
const toggleDark = () => {
  colorMode.preference = isDark.value ? 'light' : 'dark';
};

const toggleLocale = async () => {
  const next = locale.value === 'vi' ? 'en' : 'vi';
  const targetPath = switchLocalePath(next);
  await setLocale(next);
  if (targetPath) {
    await router.push({ path: targetPath, query: route.query, hash: route.hash });
  }
};

const isActive = (path: string) => {
  if (path === '/') {
    return route.path === '/' || route.path === '/en';
  }
  return route.path.startsWith(path) || route.path.startsWith(`/en${path}`);
};
</script>

<template>
  <aside
    :aria-label="$t('nav.main_aria')"
    class="fixed md:sticky bottom-0 md:top-0 left-0 right-0 md:right-auto z-40 w-full md:w-[74px] min-h-[58px] pb-[env(safe-area-inset-bottom)] md:pb-5 md:h-screen bg-[#1f2e16]/96 md:bg-[#1f2e16] dark:bg-[#141c10]/96 md:dark:bg-[#141c10] backdrop-blur-lg md:backdrop-blur-none text-white border-t md:border-t-0 md:border-r border-white/10 flex md:flex-col items-center justify-between py-1.5 md:py-5 px-1.5 sm:px-2 flex-shrink-0 transition-colors">
    <div class="flex md:flex-col items-center justify-around md:justify-start flex-1 md:flex-none md:w-auto gap-0.5 sm:gap-1 md:gap-2.5">
      <NuxtLink
        :to="localePath('/')"
        :aria-label="$t('nav.home')"
        :title="$t('nav.home')"
        :class="[
          'relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]',
          isActive('/')
            ? 'bg-[#fbfaf7] text-[#1f2e16] shadow-[0_6px_16px_rgba(0,0,0,0.22)]'
            : 'text-white/80 hover:bg-white/12 hover:text-white',
        ]">
        <span
          v-if="isActive('/')"
          class="hidden md:block absolute -left-2 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#fbe454]" />
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-[21px] sm:h-[21px]" fill="currentColor" aria-hidden="true">
          <path d="M12 3 3 10.5V20a1 1 0 0 0 1 1h5v-6h6v6h5a1 1 0 0 0 1-1v-9.5L12 3z" />
        </svg>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/business')"
        :aria-label="$t('nav.business_aria')"
        :title="$t('nav.business_title')"
        :class="[
          'relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]',
          isActive('/business') || isActive('/brands')
            ? 'bg-[#fbfaf7] text-[#1f2e16] shadow-[0_6px_16px_rgba(0,0,0,0.22)]'
            : 'text-white/80 hover:bg-white/12 hover:text-white',
        ]">
        <span
          v-if="isActive('/business') || isActive('/brands')"
          class="hidden md:block absolute -left-2 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#fbe454]" />
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-[21px] sm:h-[21px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/lens')"
        :aria-label="$t('nav.lens')"
        :title="$t('nav.lens_title')"
        :class="[
          'relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]',
          isActive('/lens') || isActive('/regions') || isActive('/provinces')
            ? 'bg-[#fbfaf7] text-[#1f2e16] shadow-[0_6px_16px_rgba(0,0,0,0.22)]'
            : 'text-white/80 hover:bg-white/12 hover:text-white',
        ]">
        <span
          v-if="isActive('/lens') || isActive('/regions') || isActive('/provinces')"
          class="hidden md:block absolute -left-2 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#fbe454]" />
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-[21px] sm:h-[21px]" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3" />
          <path d="M14.3 8.5 19.5 11.5M9.7 15.5 4.5 12.5M14.3 15.5 11.3 20.7M9.7 8.5 12.7 3.3M15.3 12 20.2 8.5M8.7 12 3.8 15.5" />
        </svg>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/favorites')"
        :aria-label="$t('nav.favorites_aria')"
        :title="$t('nav.favorites')"
        :class="[
          'relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]',
          isActive('/favorites')
            ? 'bg-[#fbfaf7] text-[#1f2e16] shadow-[0_6px_16px_rgba(0,0,0,0.22)]'
            : 'text-white/80 hover:bg-white/12 hover:text-white',
        ]">
        <span
          v-if="isActive('/favorites')"
          class="hidden md:block absolute -left-2 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#fbe454]" />
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-[21px] sm:h-[21px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <span
          v-if="wishlist.length"
          class="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#fbe454] ring-2 ring-[#1f2e16] dark:ring-[#141c10]"></span>
      </NuxtLink>

      <NuxtLink
        v-if="isBusiness"
        :to="localePath('/b2b')"
        :aria-label="$t('nav.b2b_title')"
        :title="$t('nav.b2b_title')"
        :class="[
          'relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          isActive('/b2b')
            ? 'bg-[#fbe454] text-[#1c2b12] shadow-[0_6px_16px_rgba(0,0,0,0.24)]'
            : 'text-[#fbe454] hover:bg-white/12 hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-[21px] sm:h-[21px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          <path d="M2 12h20" />
        </svg>
      </NuxtLink>

      <NuxtLink
        v-else-if="isTraveler"
        :to="localePath('/coming-soon')"
        :aria-label="$t('nav.coming_soon')"
        :title="$t('nav.coming_soon')"
        :class="[
          'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          isActive('/coming-soon')
            ? 'bg-[#fbe454] text-[#1c2b12] shadow-sm'
            : 'text-[#fbe454] hover:bg-white/12 hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-[21px] sm:h-[21px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
        </svg>
      </NuxtLink>
    </div>

    <div class="flex md:flex-col items-center gap-1 sm:gap-2 pl-1 md:pl-0 border-l md:border-l-0 border-white/10 flex-shrink-0">
      <button
        type="button"
        @click="toggleLocale"
        :aria-label="locale === 'vi' ? 'Chuyển sang Tiếng Anh (EN)' : 'Switch to Vietnamese (VI)'"
        :title="locale === 'vi' ? 'Đang xem Tiếng Việt — bấm để chuyển sang Tiếng Anh (EN)' : 'Viewing English — click to switch to Vietnamese (VI)'"
        class="flex flex-col items-center justify-center w-9 h-9 md:w-11 md:h-auto md:py-1 rounded-2xl bg-white/8 hover:bg-white/16 border border-white/15 text-white transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]">
        <span class="md:hidden text-[10px] font-black leading-none text-[#fbe454]">
          {{ locale === 'vi' ? 'VI' : 'EN' }}
        </span>
        <span class="hidden md:flex items-center gap-0.5 text-[10px] font-black leading-none tracking-tight">
          <span :class="locale === 'vi' ? 'px-1 py-0.5 rounded bg-[#fbe454] text-[#1c2b12]' : 'px-1 py-0.5 text-white/60'">VI</span>
          <span :class="locale === 'en' ? 'px-1 py-0.5 rounded bg-[#fbe454] text-[#1c2b12]' : 'px-1 py-0.5 text-white/60'">EN</span>
        </span>
      </button>

      <button
        type="button"
        @click="toggleDark"
        :aria-label="$t('theme.toggle')"
        :title="$t('theme.toggle')"
        class="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-2xl flex items-center justify-center text-white/80 hover:bg-white/12 hover:text-white transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]">
        <UIcon :name="isDark ? 'i-iconamoon-mode-light-fill' : 'i-iconamoon-mode-dark-fill'" size="20" aria-hidden="true" />
      </button>

      <NuxtLink
        :to="localePath('/settings')"
        :aria-label="$t('nav.settings')"
        :title="$t('nav.settings')"
        :class="[
          'hidden md:flex w-11 h-11 rounded-2xl items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]',
          isActive('/settings')
            ? 'bg-[#fbfaf7] text-[#1f2e16] shadow-sm'
            : 'text-white/80 hover:bg-white/12 hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </NuxtLink>
    </div>
  </aside>
</template>
