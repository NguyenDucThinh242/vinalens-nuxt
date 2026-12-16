<!--app/components/AppSidebar.vue-->
<script setup lang="ts">
const localePath = useLocalePath();
const route = useRoute();
const colorMode = useColorMode();
const { wishlist } = useWishlist();

const isDark = computed(() => colorMode.value === 'dark');
const toggleDark = () => {
  colorMode.preference = isDark.value ? 'light' : 'dark';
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
    aria-label="Điều hướng chính"
    class="fixed md:sticky bottom-0 md:top-0 left-0 right-0 md:right-auto z-40 w-full md:w-[72px] min-h-[60px] pb-[env(safe-area-inset-bottom)] md:pb-5 md:h-screen bg-white/95 dark:bg-[#111111]/95 backdrop-blur-md text-neutral-700 dark:text-neutral-300 border-t md:border-t-0 md:border-r border-neutral-200/80 dark:border-white/[0.08] flex md:flex-col items-center justify-around md:justify-between py-1.5 md:py-5 px-2 flex-shrink-0 transition-colors">
    <div class="flex md:flex-col items-center justify-around md:justify-start w-full md:w-auto gap-1 md:gap-3">
      <NuxtLink
        :to="localePath('/')"
        aria-label="Trang chủ"
        title="Trang chủ"
        :class="[
          'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
          isActive('/')
            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-sm'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" aria-hidden="true">
          <path d="M12 3 3 10.5V20a1 1 0 0 0 1 1h5v-6h6v6h5a1 1 0 0 0 1-1v-9.5L12 3z" />
        </svg>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/lens')"
        aria-label="Bản đồ 6 vùng Việt Nam"
        title="Lens - Bản đồ 6 vùng Việt Nam"
        :class="[
          'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
          isActive('/lens') || isActive('/regions') || isActive('/provinces')
            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-sm'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3" />
          <path d="M14.3 8.5 19.5 11.5M9.7 15.5 4.5 12.5M14.3 15.5 11.3 20.7M9.7 8.5 12.7 3.3M15.3 12 20.2 8.5M8.7 12 3.8 15.5" />
        </svg>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/create')"
        aria-label="Đăng ảnh mới"
        title="Đăng ảnh & Quản lý bài"
        :class="[
          'w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
          isActive('/create')
            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-sm'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/favorites')"
        aria-label="Địa điểm đã lưu"
        title="Đã lưu"
        :class="[
          'relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
          isActive('/favorites')
            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-sm'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <span
          v-if="wishlist.length"
          class="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#e60023] ring-2 ring-white dark:ring-[#111111]"></span>
      </NuxtLink>

      <NuxtLink
        :to="localePath('/categories')"
        aria-label="Chủ đề và vùng miền"
        title="Chủ đề & Vùng miền"
        :class="[
          'hidden sm:flex w-10 h-10 sm:w-11 sm:h-11 rounded-2xl items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
          isActive('/categories')
            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-sm'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <circle cx="9" cy="10" r="0.8" fill="currentColor" />
          <circle cx="12" cy="10" r="0.8" fill="currentColor" />
          <circle cx="15" cy="10" r="0.8" fill="currentColor" />
        </svg>
      </NuxtLink>
    </div>

    <div class="flex md:flex-col items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        @click="toggleDark"
        :aria-label="isDark ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Dark Mode'"
        :title="isDark ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Dark Mode'"
        class="w-10 h-10 rounded-2xl flex items-center justify-center text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]">
        <UIcon :name="isDark ? 'i-iconamoon-mode-light-fill' : 'i-iconamoon-mode-dark-fill'" size="20" aria-hidden="true" />
      </button>

      <NuxtLink
        :to="localePath('/settings')"
        aria-label="Quản lý bài đăng và cài đặt"
        title="Quản lý bài đăng & Cài đặt"
        :class="[
          'w-10 h-10 rounded-2xl flex items-center justify-center transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
          isActive('/settings')
            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-sm'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white',
        ]">
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c0 .7.4 1.3 1 1.5h.1a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 1z" />
        </svg>
      </NuxtLink>
    </div>
  </aside>
</template>
