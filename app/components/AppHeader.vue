<!--app/components/AppHeader.vue-->
<script setup>
import { useAccountRole } from '~/composables/useAccountRole';

const router = useRouter();
const route = useRoute();
const searchQuery = ref((route.query.q || '').toString());
const searchResults = ref([]);
const isLoading = ref(false);
const suggestionMenu = ref(false);
const onClickOutsideRef = ref(null);
const localePath = useLocalePath();
const switchLocalePath = useSwitchLocalePath();
const { locale, setLocale } = useI18n();
const { currentUser, canPublish, roleLabel } = useAccountRole();

const switchLanguage = async (targetCode) => {
  if (locale.value === targetCode) return;
  const targetPath = switchLocalePath(targetCode);
  await setLocale(targetCode);
  if (targetPath) {
    await router.push({ path: targetPath, query: route.query, hash: route.hash });
  }
};

const userInitial = computed(() => {
  const email = currentUser.value?.email || '';
  const name = currentUser.value?.user_metadata?.display_name || email;
  return (name || 'V').charAt(0).toUpperCase();
});

const search = () => {
  router.push({ path: localePath('/'), query: { ...route.query, q: searchQuery.value || undefined } });
  suggestionMenu.value = false;
};

async function fetch() {
  try {
    const response = await $fetch('/api/search', {
      query: { search: searchQuery.value },
    });
    searchResults.value = response.products.nodes;
  } finally {
    isLoading.value = false;
  }
}

onMounted(fetch);

const throttledFetch = useDebounceFn(async () => {
  await fetch();
}, 250);

watch(
  () => searchQuery.value,
  () => {
    isLoading.value = true;
    throttledFetch();
  }
);

const clearSearch = () => {
  suggestionMenu.value = false;
  searchQuery.value = '';
  router.push({ query: { ...route.query, q: undefined } });
};

onClickOutside(onClickOutsideRef, () => {
  suggestionMenu.value = false;
});
</script>

<template>
  <header class="sticky top-0 z-30 bg-white/95 dark:bg-[#111111]/95 backdrop-blur-md px-3 sm:px-5 lg:px-7 h-14 sm:h-[68px] flex items-center gap-2 sm:gap-3.5">
    <NuxtLink
      :aria-label="$t('header.home_aria')"
      :to="localePath('/')"
      class="flex items-center flex-shrink-0 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d] rounded-full sm:bg-[#54713d] sm:dark:bg-transparent sm:px-3 sm:py-1">
      <img
        src="/logo-icon.png"
        alt="VINALENS"
        width="38"
        height="38"
        class="sm:hidden h-9 w-9 object-contain" />
      <img
        src="/logo-full.png"
        alt="VINALENS"
        class="hidden sm:block h-8 lg:h-9 w-auto object-contain" />
    </NuxtLink>

    <div class="flex flex-1 min-w-0">
      <div
        :class="[
          'flex h-10 sm:h-11 w-full items-center rounded-full px-3.5 sm:px-4 gap-2.5 transition-colors focus-within:ring-2 focus-within:ring-neutral-900/20 dark:focus-within:ring-white/25',
          suggestionMenu
            ? 'bg-neutral-200/80 dark:bg-neutral-800'
            : 'bg-[#efefef] hover:bg-[#e5e5e2] dark:bg-[#1e1e1e] dark:hover:bg-[#272727]',
        ]">
        <UIcon name="i-iconamoon-search-bold" size="17" class="text-neutral-500 dark:text-neutral-400 flex-shrink-0" aria-hidden="true" />
        <input
          @focus="suggestionMenu = true"
          @click="suggestionMenu = true"
          :aria-label="$t('header.search_aria')"
          class="w-full min-w-0 bg-transparent text-[13px] sm:text-sm font-medium text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-500 dark:placeholder:text-neutral-400"
          type="search"
          v-model="searchQuery"
          @keyup.enter="search"
          :placeholder="$t('header.search_placeholder')" />
        <button
          v-if="searchQuery"
          type="button"
          :aria-label="$t('header.clear_search')"
          @click.stop="clearSearch"
          class="flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex-shrink-0">
          <UIcon v-if="!isLoading" name="i-iconamoon-close-circle-1-fill" size="18" aria-hidden="true" />
          <UIcon v-else name="i-svg-spinners-bars-rotate-fade" size="17" aria-hidden="true" />
        </button>
        <NuxtLink
          :to="localePath('/lens')"
          :aria-label="$t('header.open_map_aria')"
          :title="$t('header.open_map_title')"
          class="flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white p-1 rounded-full flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53713a]">
          <svg viewBox="0 0 24 24" class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </NuxtLink>
      </div>
    </div>

    <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
      <!-- Nút chuyển nhanh VI / EN tách biệt rõ ràng -->
      <div
        role="group"
        :aria-label="$t('header.switch_lang_title')"
        :title="$t('header.switch_lang_title')"
        class="inline-flex items-center p-0.5 rounded-full bg-[#efefef] dark:bg-[#1e1e1e] border border-black/[0.06] dark:border-white/10">
        <button
          type="button"
          @click="switchLanguage('vi')"
          :aria-pressed="locale === 'vi'"
          :class="[
            'h-7 sm:h-8 px-2 sm:px-2.5 rounded-full text-[11px] font-extrabold tracking-wide transition',
            locale === 'vi'
              ? 'bg-[#54713d] text-white shadow-sm'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white',
          ]">
          VI
        </button>
        <button
          type="button"
          @click="switchLanguage('en')"
          :aria-pressed="locale === 'en'"
          :class="[
            'h-7 sm:h-8 px-2 sm:px-2.5 rounded-full text-[11px] font-extrabold tracking-wide transition',
            locale === 'en'
              ? 'bg-[#54713d] text-white shadow-sm'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white',
          ]">
          EN
        </button>
      </div>

      <nav :aria-label="$t('header.b2b_services')" class="hidden md:flex items-center gap-1.5 mr-0.5">
        <NuxtLink
          :to="localePath('/b2b#about-us')"
          class="h-9 px-3 rounded-full text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center whitespace-nowrap transition">
          {{ $t('header.about_us') }}
        </NuxtLink>
        <NuxtLink
          :to="localePath('/b2b')"
          class="h-9 px-3.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] font-extrabold text-xs flex items-center gap-1 whitespace-nowrap shadow-sm transition active:scale-95">
          <span>{{ $t('header.b2b_services') }}</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
      </nav>
      <NuxtLink
        v-if="currentUser && canPublish"
        :to="localePath('/create')"
        class="hidden sm:inline-flex h-9 px-3 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white font-bold text-xs items-center whitespace-nowrap transition active:scale-95">
        {{ $t('header.publish_post') }}
      </NuxtLink>
      <NuxtLink
        v-if="currentUser"
        :to="localePath('/settings')"
        :aria-label="$t('header.account_aria')"
        :title="$t('header.account_title', { role: roleLabel })"
        class="h-9 pl-1.5 pr-2.5 sm:pr-3 rounded-full bg-[#f3f3ef] dark:bg-[#1e1e1e] hover:bg-[#e8e8e2] dark:hover:bg-[#2a2a2a] flex items-center gap-2 transition active:scale-95">
        <span class="w-7 h-7 rounded-full bg-[#54713d] text-white font-bold text-xs flex items-center justify-center">
          {{ userInitial }}
        </span>
        <span class="hidden lg:inline text-[11px] font-bold text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
          {{ roleLabel }}
        </span>
      </NuxtLink>
      <NuxtLink
        v-else
        :to="localePath('/login')"
        class="h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white font-bold text-xs sm:text-sm flex items-center justify-center whitespace-nowrap transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d] focus-visible:ring-offset-2">
        {{ $t('header.login') }}
      </NuxtLink>
    </div>
  </header>

  <div
    v-if="suggestionMenu"
    ref="onClickOutsideRef"
    class="fixed top-14 sm:top-[68px] left-0 md:left-[72px] right-0 z-50 bg-white/95 dark:bg-[#111111]/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 shadow-xl lg:rounded-b-3xl">
    <div class="max-h-[75vh] overflow-auto">
      <div v-if="isLoading" class="flex items-center justify-center h-64">
        <UIcon class="text-amber-500" name="i-svg-spinners-8-dots-rotate" size="28" />
      </div>
      <div v-else-if="!searchResults.length" class="w-full items-center flex flex-col justify-center text-center p-8">
        <p class="font-bold text-lg mb-1">{{ $t('header.no_results_title', { query: searchQuery }) }}</p>
        <p class="text-sm text-neutral-500">{{ $t('header.no_results_hint') }}</p>
      </div>
      <div v-else class="mx-auto p-4 max-w-screen-2xl">
        <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-500 mb-3">
          {{ searchQuery ? $t('header.suggested_results') : $t('header.featured_suggestions') }}
        </h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <NuxtLink
            @click="suggestionMenu = false"
            :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
            v-for="(product, i) in searchResults"
            :key="i"
            class="group select-none">
            <div class="relative aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-800">
              <img
                :alt="product.name"
                :src="product.image.sourceUrl"
                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
            </div>
            <div class="pt-2 px-1 text-xs font-semibold line-clamp-2">{{ product.name }}</div>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
  <div v-if="suggestionMenu" class="fixed inset-0 top-14 sm:top-[68px] z-20 bg-black/30 backdrop-blur-sm"></div>
</template>
