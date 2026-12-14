<!--app/components/AppHeader.vue-->
<script setup>
const router = useRouter();
const route = useRoute();
const searchQuery = ref((route.query.q || '').toString());
const searchResults = ref([]);
const isLoading = ref(false);
const suggestionMenu = ref(false);
const onClickOutsideRef = ref(null);
const localePath = useLocalePath();
const user = useSupabaseUser();
const session = useSupabaseSession();

const currentUser = computed(() => user.value || session.value?.user || null);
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
  <header class="sticky top-0 z-30 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md px-3 lg:px-6 h-16 flex items-center gap-3 lg:gap-4">
    <NuxtLink
      aria-label="VINALENS Home"
      :to="localePath('/')"
      class="flex items-center gap-2 flex-shrink-0 transition active:scale-95">
      <img
        src="/logo-icon.png"
        alt="VINALENS"
        class="h-10 w-10 sm:h-11 sm:w-11 object-cover rounded-full border border-neutral-200 dark:border-neutral-700 bg-white" />
      <span class="hidden sm:inline font-black tracking-tight text-lg text-[#53713a] dark:text-[#a3c585]">
        VINA<span class="text-[#f5b301]">LENS</span>
      </span>
    </NuxtLink>

    <div class="flex flex-1 min-w-0">
      <div
        :class="[
          'flex h-11 w-full items-center rounded-xl lg:rounded-full px-3.5 gap-2.5 transition-all',
          suggestionMenu
            ? 'bg-neutral-200/80 dark:bg-neutral-800'
            : 'bg-neutral-100 hover:bg-neutral-200/70 dark:bg-neutral-900 dark:hover:bg-neutral-800',
        ]">
        <UIcon name="i-iconamoon-search-bold" size="18" class="text-neutral-500 dark:text-neutral-400 flex-shrink-0" />
        <input
          @focus="suggestionMenu = true"
          @click="suggestionMenu = true"
          class="w-full bg-transparent text-sm font-medium text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-500 dark:placeholder:text-neutral-400"
          type="text"
          v-model="searchQuery"
          @keyup.enter="search"
          placeholder="Tìm kiếm địa điểm, lễ hội, văn hoá..." />
        <button
          v-if="searchQuery"
          type="button"
          @click.stop="clearSearch"
          class="flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
          <UIcon v-if="!isLoading" name="i-iconamoon-close-circle-1-fill" size="20" />
          <UIcon v-else name="i-svg-spinners-bars-rotate-fade" size="18" />
        </button>
        <NuxtLink
          :to="localePath('/lens')"
          title="Khám phá bằng Bản đồ 6 vùng Việt Nam"
          class="flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white p-1 rounded-full">
          <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </NuxtLink>
      </div>
    </div>

    <div class="flex items-center gap-2 flex-shrink-0">
      <NuxtLink
        v-if="currentUser"
        :to="localePath('/settings')"
        title="Tài khoản & Quản lý bài đăng"
        class="w-9 h-9 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm flex items-center justify-center shadow-sm transition active:scale-95">
        {{ userInitial }}
      </NuxtLink>
      <NuxtLink
        v-else
        :to="localePath('/login')"
        class="h-9 px-3.5 rounded-full bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 font-bold text-xs sm:text-sm flex items-center justify-center whitespace-nowrap transition active:scale-95">
        Đăng nhập
      </NuxtLink>
    </div>
  </header>

  <div
    v-if="suggestionMenu"
    ref="onClickOutsideRef"
    class="fixed top-16 left-0 md:left-[74px] right-0 z-50 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 shadow-xl lg:rounded-b-3xl">
    <div class="max-h-[75vh] overflow-auto">
      <div v-if="isLoading" class="flex items-center justify-center h-64">
        <UIcon class="text-amber-500" name="i-svg-spinners-8-dots-rotate" size="28" />
      </div>
      <div v-else-if="!searchResults.length" class="w-full items-center flex flex-col justify-center text-center p-8">
        <p class="font-bold text-lg mb-1">Không tìm thấy "{{ searchQuery }}"</p>
        <p class="text-sm text-neutral-500">Thử từ khoá như Hà Giang, Hội An, Đà Lạt, Cao Bằng...</p>
      </div>
      <div v-else class="mx-auto p-4 max-w-screen-2xl">
        <h2 class="text-sm font-bold uppercase tracking-wider text-neutral-500 mb-3">
          {{ searchQuery ? 'Kết quả gợi ý' : 'Gợi ý khám phá Việt Nam' }}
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
  <div v-if="suggestionMenu" class="fixed inset-0 top-16 z-20 bg-black/30 backdrop-blur-sm"></div>
</template>
