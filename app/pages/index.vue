<!--app/pages/index.vue-->
<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const { name } = useAppConfig().site;
const { canPublish } = useAccountRole();

const { t } = useI18n();

const tabs = computed(() => [
  { key: '', label: t('tabs.for_you') },
  { key: 'lang-nghe', label: t('tabs.craft') },
  { key: 'am-thuc', label: t('tabs.cuisine') },
  { key: 'di-san', label: t('tabs.heritage') },
  { key: 'con-nguoi', label: t('tabs.people') },
  { key: 'trai-nghiem', label: t('tabs.experience') },
  { key: 'le-hoi', label: t('tabs.festival') },
]);

useHead(() => {
  const q = typeof route.query.q === 'string' ? route.query.q : undefined;
  const category = typeof route.query.category === 'string' ? route.query.category : undefined;
  const tabMatch = tabs.value.find((tItem) => tItem.key === category);
  let title = '';
  if (category === 'about-us') title = t('header.about_us');
  else if (tabMatch && tabMatch.key) title = tabMatch.label;
  else if (category) title = category;
  if (q) title = t('search.search_title', { query: q });
  return {
    title,
    ogTitle: title || name,
  };
});

const TAB_KEYS = computed(() => new Set(tabs.value.map((t) => t.key).filter(Boolean)));
const productsData = ref<any[]>([]);
const isLoading = ref(false);
const hasFetched = ref(false);

const activeTabKey = computed(() => {
  const cat = route.query.category?.toString() || '';
  if (cat === 'about-us') return 'about-us';
  if (TAB_KEYS.value.has(cat)) return cat;
  return '';
});

const activeRegionOrProvince = computed(() => {
  const cat = route.query.category?.toString() || '';
  const prov = route.query.province?.toString() || '';
  if (prov) return prov;
  if (cat && cat !== 'about-us' && !TAB_KEYS.value.has(cat)) return cat;
  return '';
});

const setTab = (key: string) => {
  const query = { ...route.query };
  if (key) {
    query.category = key;
  } else {
    delete query.category;
  }
  delete query.province;
  router.push({ query });
};

const clearFilter = () => {
  const query = { ...route.query };
  delete query.category;
  delete query.province;
  delete query.q;
  router.push({ query });
};

const variables = computed(() => ({
  search: route.query.q,
  order: route.query.orderby?.toString().toUpperCase() || 'DESC',
  field: route.query.fieldby?.toString().toUpperCase() || 'RANDOM',
  category: route.query.category,
  province: route.query.province,
}));

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function buildSmeBoostedFeed(nodes: any[], randomize: boolean, shouldBoostSme: boolean): any[] {
  if (!shouldBoostSme) {
    return randomize ? shuffleArray(nodes) : nodes;
  }

  const smeNodes = nodes.filter((p) => Boolean(p?.businessId));
  const otherNodes = nodes.filter((p) => !p?.businessId);
  if (!smeNodes.length) {
    return randomize ? shuffleArray(nodes) : nodes;
  }

  // Xoay vòng đều 5 SMEs để cả 5 doanh nghiệp đều xuất hiện ngay ở nhóm bài đầu trang
  const byBiz = new Map<number, any[]>();
  for (const item of smeNodes) {
    const bid = Number(item.businessId);
    if (!byBiz.has(bid)) byBiz.set(bid, []);
    byBiz.get(bid)!.push(item);
  }
  const bizKeys = randomize ? shuffleArray(Array.from(byBiz.keys())) : Array.from(byBiz.keys());
  for (const k of bizKeys) {
    if (randomize) byBiz.set(k, shuffleArray(byBiz.get(k)!));
  }

  const smeQueue: any[] = [];
  let left = smeNodes.length;
  while (left > 0) {
    for (const k of bizKeys) {
      const bucket = byBiz.get(k);
      if (bucket && bucket.length > 0) {
        smeQueue.push(bucket.shift()!);
        left--;
      }
    }
  }

  const otherQueue = randomize ? shuffleArray(otherNodes) : [...otherNodes];
  // Mẫu xen kẽ 6 bài SME / 10 bài đầu trang: [SME, SME, Khác, SME, Khác, SME, SME, Khác, SME, Khác]
  const pattern = [1, 1, 0, 1, 0, 1, 1, 0, 1, 0];
  const result: any[] = [];
  let patIdx = 0;

  while (smeQueue.length > 0 && otherQueue.length > 0) {
    const pickSme = pattern[patIdx % pattern.length] === 1;
    patIdx++;
    if (pickSme) result.push(smeQueue.shift()!);
    else result.push(otherQueue.shift()!);
  }

  return [...result, ...smeQueue, ...otherQueue];
}

const columnCount = ref(4);
const updateColumnCount = () => {
  if (!import.meta.client) return;
  const w = window.innerWidth;
  columnCount.value = w >= 1280 ? 4 : w >= 768 ? 3 : 2;
};

async function fetchPosts() {
  if (activeTabKey.value === 'about-us') return;
  isLoading.value = true;
  try {
    const response = await $fetch('/api/products', {
      query: variables.value,
    });
    const nodes = response.products.nodes;
    const isUnfilteredForYou = !activeTabKey.value && !activeRegionOrProvince.value && !route.query.q;
    productsData.value = buildSmeBoostedFeed(nodes, variables.value.field === 'RANDOM', isUnfilteredForYou);
    hasFetched.value = true;
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  updateColumnCount();
  window.addEventListener('resize', updateColumnCount);
  if (route.query.category === 'about-us') {
    router.replace(localePath('/b2b#about-us'));
    return;
  }
  fetchPosts();
});

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('resize', updateColumnCount);
  }
});
watch(
  () => route.query,
  () => {
    if (route.query.category === 'about-us') {
      router.replace(localePath('/b2b#about-us'));
      return;
    }
    fetchPosts();
  },
);

const products = computed(() => productsData.value);
const masonryColumns = computed(() => {
  const cols = Math.max(2, columnCount.value);
  const buckets: any[][] = Array.from({ length: cols }, () => []);
  products.value.forEach((item, idx) => {
    buckets[idx % cols]!.push(item);
  });
  return buckets;
});
const productsEmpty = computed(() => hasFetched.value && !isLoading.value && productsData.value.length === 0);
</script>

<template>
  <div class="px-3 sm:px-5 lg:px-7 pt-2 pb-6">
    <div class="flex items-start justify-between gap-2 sm:gap-3 mb-4 sm:mb-6">
      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          @click="setTab(tab.key)"
          :class="[
            'px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-bold text-xs sm:text-sm whitespace-nowrap transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d]',
            activeTabKey === tab.key && !activeRegionOrProvince
              ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
              : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 hover:text-neutral-900 dark:hover:text-white',
          ]">
          {{ tab.label }}
        </button>

        <div
          v-if="activeRegionOrProvince"
          class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#54713d] text-white text-xs font-bold whitespace-nowrap max-w-full">
          <span class="truncate">{{ activeRegionOrProvince }}</span>
          <button type="button" @click="clearFilter" class="hover:opacity-75 ml-0.5 flex-shrink-0" :aria-label="$t('filter.clear_filter')">✕</button>
        </div>
      </div>

      <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        <NuxtLink
          :to="localePath('/b2b')"
          class="md:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition-colors shadow-sm active:scale-95">
          <span>{{ $t('header.b2b_store_mobile') }}</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/lens')"
          class="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#efefef] hover:bg-[#e2e2df] dark:bg-[#1e1e1e] dark:hover:bg-[#2a2a2a] text-xs font-bold text-neutral-800 dark:text-neutral-200 transition-colors">
          <span>{{ $t('home.map_6_regions') }}</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <ButtonSortBy />
      </div>
    </div>

    <div class="mb-5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
      <div class="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#233318] via-[#3b5229] to-[#54713d] text-white px-5 py-4 flex flex-col justify-between gap-3 shadow-sm border border-white/10">
        <div class="space-y-1.5">
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] text-[10px] font-black uppercase tracking-wider">
            {{ $t('home.b2b_badge') }}
          </span>
          <p class="text-sm sm:text-[15px] font-bold text-white leading-snug">
            {{ $t('home.b2b_desc') }}
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <NuxtLink
            :to="localePath('/business')"
            class="text-xs font-bold text-[#fbe454] hover:underline">
            Khám phá 5 SMEs Ninh Bình tiêu biểu →
          </NuxtLink>
          <NuxtLink
            :to="localePath('/b2b#packages')"
            class="px-4 py-2 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold transition active:scale-95 whitespace-nowrap shadow-xs">
            {{ $t('home.b2b_cta') }}
          </NuxtLink>
        </div>
      </div>

      <NuxtLink
        :to="localePath('/lens?view=ninh-binh-3d')"
        class="lg:col-span-5 group relative h-40 sm:h-44 lg:h-[172px] rounded-2xl overflow-hidden border border-[#54713d]/40 hover:border-[#fbe454] shadow-md transition-all duration-300 hover:-translate-y-0.5 bg-[#1a2816]">
        <img
          src="/images/vinalens-ninh-binh-banner.jpg"
          :alt="$t('home.nb3d_title')"
          class="w-full h-full object-cover object-[center_58%] transition-transform duration-700 group-hover:scale-105 block" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />
        <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-[#fbe454]/40 text-[#fbe454] text-[10px] font-black uppercase tracking-wider">
          {{ $t('home.nb3d_badge') }}
        </span>
        <span class="absolute bottom-2.5 right-2.5 px-3.5 py-1.5 rounded-full bg-[#1c2b12]/85 group-hover:bg-[#fbe454] group-hover:text-[#1c2b12] backdrop-blur-md border border-[#fbe454]/50 text-[#fbe454] text-[11px] sm:text-xs font-extrabold transition-colors whitespace-nowrap shadow-sm">
          {{ $t('home.nb3d_cta') }}
        </span>
      </NuxtLink>
    </div>

    <Transition name="vl-tab-switch" mode="out-in">
      <div v-if="activeTabKey === 'about-us'" key="about-us" class="max-w-5xl mx-auto py-4 vl-hero-enter">
      <div class="rounded-[28px] sm:rounded-[32px] bg-[#fbfbf9] dark:bg-[#1a1a1a] border border-[#e5e5e0] dark:border-white/[0.08] p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
        <div class="overflow-hidden rounded-2xl sm:rounded-[24px] bg-[#54713d] shadow-md">
          <img
            src="/about-banner.jpg"
            alt="VINALENS"
            class="w-full h-auto aspect-[16/9] object-cover block" />
        </div>

        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 px-1">
          <div class="space-y-2.5 max-w-2xl">
            <span class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">
              {{ $t('home.about_eyebrow') }}
            </span>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white leading-tight">
              {{ $t('home.about_title') }}
            </h1>
            <p class="text-sm sm:text-base text-[#33332e] dark:text-neutral-300 leading-relaxed">
              {{ $t('home.about_desc') }}
            </p>
          </div>
          <div class="flex flex-wrap gap-3 flex-shrink-0">
            <NuxtLink
              :to="localePath('/lens')"
              class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-sm font-bold transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d] focus-visible:ring-offset-2">
              {{ $t('home.open_6_regions') }}
            </NuxtLink>
            <NuxtLink
              v-if="canPublish"
              :to="localePath('/create')"
              class="px-5 py-2.5 rounded-full bg-[#e5e5e0] hover:bg-[#dadad3] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#111111] dark:text-white text-sm font-bold transition-colors active:scale-95">
              {{ $t('home.share_photos') }}
            </NuxtLink>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#e5e5e0] dark:border-white/[0.08]">
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#54713d] dark:text-[#8fb573] mb-1.5">{{ $t('home.card1_title') }}</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              {{ $t('home.card1_desc') }}
            </p>
          </div>
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#54713d] dark:text-[#8fb573] mb-1.5">{{ $t('home.card2_title') }}</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              {{ $t('home.card2_desc') }}
            </p>
          </div>
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#54713d] dark:text-[#8fb573] mb-1.5">{{ $t('home.card3_title') }}</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              {{ $t('home.card3_desc') }}
            </p>
          </div>
        </div>
      </div>
    </div>

      <div
        v-else-if="isLoading || !hasFetched"
        :key="'loading-' + activeTabKey"
        class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
        <ProductsSkeleton />
      </div>

      <div
        v-else-if="!productsEmpty"
        :key="'feed-' + activeTabKey + '-' + (activeRegionOrProvince || 'all')"
        class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5 items-start">
        <div v-for="(colItems, colIdx) in masonryColumns" :key="colIdx" class="min-w-0">
          <ProductCard :products="colItems" />
        </div>
      </div>

      <ProductsEmpty v-else :key="'empty-' + activeTabKey" />
    </Transition>
  </div>
</template>
