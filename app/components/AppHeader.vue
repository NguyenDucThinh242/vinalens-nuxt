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
  <header class="sticky top-0 z-30 bg-[#fbfaf7]/92 dark:bg-[#10120f]/92 backdrop-blur-xl border-b border-[#181916]/[0.07] dark:border-white/[0.08] px-2.5 sm:px-5 lg:px-7 h-14 sm:h-[68px] flex items-center gap-2 sm:gap-3.5">
    <NuxtLink
      :aria-label="$t('header.home_aria')"
      :to="localePath('/')"
      class="flex items-center flex-shrink-0 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38] rounded-full sm:bg-[#1f2e16] sm:dark:bg-white/[0.06] sm:ring-1 sm:ring-black/5 sm:dark:ring-white/10 sm:px-3.5 sm:py-1.5 shadow-2xs">
      <img
        src="/logo-icon.png"
        alt="VINALENS"
        width="36"
        height="36"
        class="sm:hidden h-9 w-9 object-contain" />
      <img
        src="/logo-full.png"
        alt="VINALENS"
        class="hidden sm:block h-7 lg:h-[30px] w-auto object-contain" />
    </NuxtLink>

    <!-- Airbnb + Pinterest inspired tactile search pill -->
    <div class="flex flex-1 min-w-0">
      <div
        :class="[
          'flex h-10 sm:h-11 w-full items-center rounded-full px-3.5 sm:px-4 gap-2.5 transition-all duration-150 border',
          suggestionMenu
            ? 'bg-white dark:bg-[#171a16] border-[#4e6b38] ring-4 ring-[#4e6b38]/12 dark:ring-[#fbe454]/12'
            : 'bg-white dark:bg-[#171a16] border-[#181916]/[0.1] dark:border-white/[0.1] shadow-[0_2px_8px_rgba(24,25,22,0.035)] hover:border-[#181916]/25 dark:hover:border-white/25',
        ]">
        <UIcon name="i-iconamoon-search-bold" size="17" class="text-[#5e6057] dark:text-neutral-400 flex-shrink-0" aria-hidden="true" />
        <input
          @focus="suggestionMenu = true"
          @click="suggestionMenu = true"
          :aria-label="$t('header.search_aria')"
          class="w-full min-w-0 bg-transparent text-[13px] sm:text-sm font-medium text-[#181916] dark:text-[#f4f4ef] outline-none placeholder:text-[#7c7e74] dark:placeholder:text-neutral-500"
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
          class="flex items-center justify-center w-7 h-7 rounded-full bg-[#f3f2ec] dark:bg-white/10 text-[#3f572c] dark:text-[#fbe454] hover:bg-[#4e6b38] hover:text-white dark:hover:bg-[#fbe454] dark:hover:text-[#181916] transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38]">
          <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </NuxtLink>
      </div>
    </div>

    <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
      <div
        role="group"
        :aria-label="$t('header.switch_lang_title')"
        :title="$t('header.switch_lang_title')"
        class="hidden sm:inline-flex items-center p-0.5 rounded-full bg-[#f3f2ec] dark:bg-[#171a16] border border-[#181916]/[0.08] dark:border-white/10">
        <button
          type="button"
          @click="switchLanguage('vi')"
          :aria-pressed="locale === 'vi'"
          :class="[
            'h-7 sm:h-8 px-2 sm:px-2.5 rounded-full text-[11px] font-extrabold tracking-wide transition',
            locale === 'vi'
              ? 'bg-[#1f2e16] dark:bg-[#fbe454] text-white dark:text-[#181916] shadow-2xs'
              : 'text-[#5e6057] dark:text-neutral-400 hover:text-[#181916] dark:hover:text-white',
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
              ? 'bg-[#1f2e16] dark:bg-[#fbe454] text-white dark:text-[#181916] shadow-2xs'
              : 'text-[#5e6057] dark:text-neutral-400 hover:text-[#181916] dark:hover:text-white',
          ]">
          EN
        </button>
      </div>

      <nav :aria-label="$t('header.b2b_services')" class="hidden md:flex items-center gap-1.5 mr-0.5">
        <NuxtLink
          :to="localePath('/b2b#about-us')"
          class="vl-btn h-9 px-3.5 rounded-full text-xs font-semibold text-[#33352f] dark:text-neutral-200 hover:bg-[#f3f2ec] dark:hover:bg-white/10 flex items-center whitespace-nowrap">
          {{ $t('header.about_us') }}
        </NuxtLink>
        <NuxtLink
          :to="localePath('/b2b')"
          class="vl-btn group h-9 px-4 rounded-full bg-[#1f2e16] hover:bg-[#2d4220] dark:bg-[#fbe454] dark:hover:bg-[#f4db3b] text-[#fbe454] dark:text-[#181916] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shadow-2xs">
          <span>{{ $t('header.b2b_services') }}</span>
          <span aria-hidden="true" class="vl-arrow">→</span>
        </NuxtLink>
      </nav>
      <NuxtLink
        v-if="currentUser && canPublish"
        :to="localePath('/create')"
        class="vl-btn hidden sm:inline-flex h-9 px-3.5 rounded-full bg-[#4e6b38] hover:bg-[#3f582d] text-white font-bold text-xs items-center whitespace-nowrap shadow-2xs">
        {{ $t('header.publish_post') }}
      </NuxtLink>
      <NuxtLink
        v-if="currentUser"
        :to="localePath('/settings')"
        :aria-label="$t('header.account_aria')"
        :title="$t('header.account_title', { role: roleLabel })"
        class="vl-btn h-9 pl-1.5 pr-2.5 sm:pr-3 rounded-full bg-white dark:bg-[#171a16] border border-[#181916]/[0.09] dark:border-white/10 hover:border-[#4e6b38]/50 flex items-center gap-2 shadow-2xs">
        <span class="w-6.5 h-6.5 rounded-full bg-[#4e6b38] text-white font-bold text-xs flex items-center justify-center">
          {{ userInitial }}
        </span>
        <span class="hidden lg:inline text-[11px] font-bold text-[#181916] dark:text-neutral-200 whitespace-nowrap">
          {{ roleLabel }}
        </span>
      </NuxtLink>
      <NuxtLink
        v-else
        :to="localePath('/login')"
        class="vl-btn h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-[#4e6b38] hover:bg-[#3f582d] text-white font-bold text-xs sm:text-sm flex items-center justify-center whitespace-nowrap shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38] focus-visible:ring-offset-2">
        {{ $t('header.login') }}
      </NuxtLink>
    </div>
  </header>

  <div
    v-if="suggestionMenu"
    ref="onClickOutsideRef"
    class="fixed top-14 sm:top-[68px] left-0 md:left-[74px] right-0 z-50 bg-[#fbfaf7]/98 dark:bg-[#171a16]/98 backdrop-blur-xl border-b border-[#181916]/10 dark:border-white/10 shadow-[0_20px_48px_rgba(24,25,22,0.14)] lg:rounded-b-3xl">
    <div class="max-h-[75vh] overflow-auto">
      <div v-if="isLoading" class="flex items-center justify-center h-56">
        <UIcon class="text-[#4e6b38] dark:text-[#fbe454]" name="i-svg-spinners-8-dots-rotate" size="26" />
      </div>
      <div v-else-if="!searchResults.length" class="w-full items-center flex flex-col justify-center text-center p-10">
        <p class="font-bold text-base mb-1">{{ $t('header.no_results_title', { query: searchQuery }) }}</p>
        <p class="text-sm text-[#5e6057] dark:text-neutral-400">{{ $t('header.no_results_hint') }}</p>
      </div>
      <div v-else class="mx-auto p-5 max-w-screen-2xl">
        <h2 class="text-xs font-bold uppercase tracking-wider text-[#5e6057] dark:text-neutral-400 mb-3.5">
          {{ searchQuery ? $t('header.suggested_results') : $t('header.featured_suggestions') }}
        </h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
          <NuxtLink
            @click="suggestionMenu = false"
            :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
            v-for="(product, i) in searchResults"
            :key="i"
            class="group select-none vl-card-lift">
            <div class="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#f3f2ec] dark:bg-neutral-800 ring-1 ring-black/[0.06] dark:ring-white/10">
              <img
                :alt="product.name"
                :src="product.image.sourceUrl"
                class="h-full w-full object-cover vl-photo-zoom" />
            </div>
            <div class="pt-2 px-0.5 text-xs font-semibold text-[#181916] dark:text-neutral-100 line-clamp-2 group-hover:text-[#4e6b38] dark:group-hover:text-[#fbe454] transition-colors">
              {{ product.name }}
            </div>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
  <div v-if="suggestionMenu" class="fixed inset-0 top-14 sm:top-[68px] z-20 bg-black/25 backdrop-blur-xs"></div>
</template>
