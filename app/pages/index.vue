<!--app/pages/index.vue-->
<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const { name } = useAppConfig().site;
const { canPublish } = useAccountRole();
const { loadB2BConfig, getPackageImage } = useB2BShowcaseConfig();

const { t } = useI18n();

const b2bSlashStrips = computed(() => [
  { code: '01', slug: 'local-explore', fallback: '/images/packages/01-local-explore.jpg', label: 'Gói 01 · 0đ' },
  { code: '02', slug: 'local-starter', fallback: '/images/packages/02-local-starter.jpg', label: 'Gói 02 · 4,9tr' },
  { code: '03', slug: 'local-story', fallback: '/images/packages/03-local-story.jpg', label: 'Gói 03 · 9,9tr' },
  { code: '04', slug: 'local-signature', fallback: '/images/packages/04-local-signature.jpg', label: 'Gói 04 · 19,9tr+' },
  { code: '05', slug: 'local-growth', fallback: '/images/packages/05-local-growth.jpg', label: 'Gói 05 · Duy trì' },
]);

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
  if (cat === 'for-you') return '';
  if (TAB_KEYS.value.has(cat)) return cat;
  return '';
});

const activeRegionOrProvince = computed(() => {
  const cat = route.query.category?.toString() || '';
  const prov = route.query.province?.toString() || '';
  if (prov) return prov;
  if (cat && cat !== 'about-us' && cat !== 'for-you' && !TAB_KEYS.value.has(cat)) return cat;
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

  // Luôn ghim 2 bài mới đăng gần nhất (từ bất kỳ tab con nào: Con người, Làng nghề, Ẩm thực, Di sản, Trải nghiệm, Lễ hội...)
  // lên ngay hàng đầu của "Dành cho bạn" để bài vừa đăng ở bất kỳ phương diện nào cũng hiện tức thì ở khung cha Dành cho bạn.
  const userCreatedSorted = [...nodes]
    .filter((p) => p?.userId != null || p?.businessId != null)
    .sort((a, b) => Number(b.databaseId || 0) - Number(a.databaseId || 0));
  const pinnedNewest = userCreatedSorted.slice(0, 2);
  const pinnedIds = new Set(pinnedNewest.map((p) => Number(p.databaseId)));

  const remainingNodes = nodes.filter((p) => !pinnedIds.has(Number(p.databaseId)));
  const smeNodes = remainingNodes.filter((p) => Boolean(p?.businessId));
  const otherNodes = remainingNodes.filter((p) => !p?.businessId);
  if (!smeNodes.length) {
    return [...pinnedNewest, ...(randomize ? shuffleArray(otherNodes) : otherNodes)];
  }

  // Xoay vòng đều 5 SMEs; giữ bài mới nhất của từng SME ở lượt đầu để bài mới luôn nổi trên trang đầu
  const byBiz = new Map<number, any[]>();
  for (const item of smeNodes) {
    const bid = Number(item.businessId);
    if (!byBiz.has(bid)) byBiz.set(bid, []);
    byBiz.get(bid)!.push(item);
  }
  const bizKeys = randomize ? shuffleArray(Array.from(byBiz.keys())) : Array.from(byBiz.keys());
  for (const k of bizKeys) {
    const list = [...byBiz.get(k)!].sort((a, b) => Number(b.databaseId || 0) - Number(a.databaseId || 0));
    if (randomize && list.length > 1) {
      byBiz.set(k, [list[0]!, ...shuffleArray(list.slice(1))]);
    } else {
      byBiz.set(k, list);
    }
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
  const result: any[] = [...pinnedNewest];
  let patIdx = pinnedNewest.filter((p) => Boolean(p?.businessId)).length;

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
  loadB2BConfig();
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
  <div class="px-3 sm:px-5 lg:px-7 pt-3 pb-8">
    <!-- Thanh danh mục kiểu Pinterest + Airbnb: nền trung tính, tương phản sắc nét -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 mb-4 sm:mb-5">
      <div class="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-visible no-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0 pb-0.5 sm:pb-0 flex-1 min-w-0">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          @click="setTab(tab.key)"
          :class="[
            'vl-btn flex-shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-bold text-xs sm:text-[13.5px] tracking-[-0.01em] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38]',
            activeTabKey === tab.key && !activeRegionOrProvince
              ? 'bg-[#181916] text-[#fbfaf7] dark:bg-[#f4f4ef] dark:text-[#181916] shadow-2xs'
              : 'text-[#5e6057] dark:text-[#a3a69c] hover:bg-[#f3f2ec] dark:hover:bg-[#1c201b] hover:text-[#181916] dark:hover:text-white',
          ]">
          {{ tab.label }}
        </button>

        <div
          v-if="activeRegionOrProvince"
          class="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4e6b38] text-white text-xs font-bold whitespace-nowrap max-w-full shadow-2xs">
          <span class="truncate">{{ activeRegionOrProvince }}</span>
          <button type="button" @click="clearFilter" class="hover:opacity-75 ml-0.5 flex-shrink-0" :aria-label="$t('filter.clear_filter')">✕</button>
        </div>
      </div>

      <div class="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 flex-shrink-0 w-full sm:w-auto">
        <NuxtLink
          :to="localePath('/b2b')"
          class="vl-btn md:hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1f2e16] text-[#fbe454] text-xs font-bold shadow-2xs">
          <span>{{ $t('header.b2b_store_mobile') }}</span>
          <span aria-hidden="true" class="vl-arrow">→</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/lens')"
          class="vl-btn group hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#f3f2ec] dark:bg-[#171a16] dark:hover:bg-[#20241e] border border-[#181916]/[0.09] dark:border-white/10 text-xs font-bold text-[#181916] dark:text-neutral-200 shadow-2xs">
          <span>{{ $t('home.map_6_regions') }}</span>
          <span aria-hidden="true" class="vl-arrow">→</span>
        </NuxtLink>
        <ButtonSortBy />
      </div>
    </div>

    <!-- Khối Spotlight Kép: Ghép 5 lát chéo / / / / / đại diện 5 Gói B2B + Map Ninh Bình 3D kèm nhãn rõ tương phản -->
    <div class="vl-hero-enter mb-5 sm:mb-6 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
      <div class="lg:col-span-7 relative overflow-hidden rounded-[22px] bg-[#162211] text-white sm:px-6 sm:py-4 min-h-[168px] lg:h-[184px] flex flex-col justify-between gap-0 sm:gap-3 ring-1 ring-white/15 shadow-[0_10px_28px_-12px_rgba(24,25,22,0.28)]">
        <!-- Mobile: Dải 5 ảnh xếp ngang gọn phía trên, không đè chữ -->
        <div
          class="grid grid-cols-5 h-24 w-full sm:hidden border-b border-white/10 select-none"
          aria-label="5 gói giải pháp B2B">
          <NuxtLink
            v-for="strip in b2bSlashStrips"
            :key="'m-' + strip.code"
            :to="localePath(`/b2b/demo/${strip.slug}`)"
            :title="strip.label"
            class="relative h-full overflow-hidden border-l border-[#162211] first:border-l-0">
            <img
              :src="getPackageImage(strip.slug, strip.fallback)"
              :alt="strip.label"
              loading="eager"
              class="w-full h-full object-cover" />
            <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#181916]/85 text-[#fbe454] text-[9px] font-extrabold tracking-wider border border-[#fbe454]/35">
              {{ strip.code }}
            </span>
          </NuxtLink>
        </div>

        <!-- Desktop/Tablet: 5 lát cắt chéo / / / / / tương ứng 5 gói B2B -->
        <div
          class="hidden sm:flex absolute inset-y-0 right-[-26px] w-[67%] -skew-x-[15deg] overflow-hidden select-none"
          aria-label="5 gói giải pháp B2B">
          <NuxtLink
            v-for="(strip, idx) in b2bSlashStrips"
            :key="strip.code"
            :to="localePath(`/b2b/demo/${strip.slug}`)"
            :title="strip.label"
            class="group/sl relative flex-1 h-full overflow-hidden border-l-2 border-[#162211] first:border-l-0 transition-[flex-grow] duration-300 hover:flex-[1.45]">
            <img
              :src="getPackageImage(strip.slug, strip.fallback)"
              :alt="strip.label"
              loading="eager"
              class="w-[155%] max-w-none h-full -ml-[27%] skew-x-[15deg] scale-[1.16] object-cover transition-transform duration-500 group-hover/sl:scale-[1.25] brightness-[0.94] group-hover/sl:brightness-105" />
            <span
              :class="[
                'inline-block absolute top-2.5 skew-x-[15deg] px-1.5 py-0.5 rounded bg-[#181916]/80 text-[#fbe454] text-[9.5px] font-extrabold tracking-wider border border-[#fbe454]/35 opacity-90 group-hover/sl:opacity-100 group-hover/sl:bg-[#fbe454] group-hover/sl:text-[#181916] transition-colors',
                idx === 4 ? 'left-2.5' : 'left-1/2 -translate-x-1/2',
              ]">
              {{ strip.code }}
            </span>
          </NuxtLink>
        </div>

        <!-- Lớp chuyển mềm bên trái để chữ luôn nổi rõ mà vẫn khoe trọn 5 lát chéo / / / / / bên phải -->
        <div
          style="background: linear-gradient(90deg, #162211 0%, #162211 33%, rgba(22,34,17,0.72) 44%, rgba(22,34,17,0) 55%);"
          class="hidden sm:block absolute inset-0 pointer-events-none" />

        <div class="relative z-10 px-4 pt-3.5 pb-2.5 sm:p-0 space-y-1.5 sm:space-y-2 sm:max-w-[46%] pointer-events-none">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-block px-2.5 py-0.5 rounded-full bg-[#fbe454] text-[#181916] text-[10px] font-extrabold uppercase tracking-wider shadow-2xs">
              {{ $t('home.b2b_badge') }}
            </span>
            <span class="inline sm:hidden xl:inline text-[11px] font-medium text-white/80">
              {{ $t('home.b2b_tiers') }}
            </span>
          </div>
          <p class="text-[15px] sm:text-[16.5px] font-bold tracking-[-0.01em] text-[#fbfaf7] leading-snug drop-shadow-xs">
            {{ $t('home.b2b_desc') }}
          </p>
        </div>

        <div class="relative z-10 px-4 pb-4 pt-2.5 sm:p-0 sm:pt-2 mx-0 flex flex-col items-stretch sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-white/15 pointer-events-none">
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-[11.5px] sm:text-xs font-semibold pointer-events-auto">
            <NuxtLink
              :to="localePath('/business')"
              class="group/lnk inline-flex items-center gap-1 text-[#fbe454] hover:text-white transition-colors drop-shadow-xs">
              <span>{{ $t('home.b2b_partners_link') }}</span>
              <span aria-hidden="true" class="vl-arrow">→</span>
            </NuxtLink>
            <span class="text-white/40">·</span>
            <NuxtLink
              :to="localePath('/b2b/showcase')"
              class="group/lnk inline-flex items-center gap-1 text-white hover:text-[#fbe454] transition-colors drop-shadow-xs">
              <span>{{ $t('home.b2b_showcase_link') }}</span>
              <span aria-hidden="true" class="vl-arrow">→</span>
            </NuxtLink>
          </div>
          <NuxtLink
            :to="localePath('/b2b#packages')"
            class="vl-btn pointer-events-auto w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 rounded-full bg-[#fbe454] hover:bg-[#f4db3b] text-[#181916] text-xs font-extrabold whitespace-nowrap shadow-md inline-flex items-center gap-1">
            <span>{{ $t('home.b2b_cta') }}</span>
          </NuxtLink>
        </div>
      </div>

      <NuxtLink
        :to="localePath('/lens?view=ninh-binh-3d')"
        class="lg:col-span-5 group relative h-44 sm:h-48 lg:h-[184px] rounded-[22px] overflow-hidden ring-1 ring-[#181916]/12 dark:ring-white/15 hover:ring-[#fbe454] shadow-[0_10px_28px_-12px_rgba(24,25,22,0.28)] vl-card-lift bg-[#d0e0d6]">
        <img
          src="/images/ninh-binh-3d-map-banner.jpg"
          :alt="$t('home.nb3d_title')"
          class="w-full h-full object-cover object-center vl-photo-zoom block" />
        <!-- Nút/nhãn TIÊU ĐIỂM 3D nền đậm đặc 100% (#1c2817) tương phản rõ nét với chữ vàng #fbe454 -->
        <span
          style="background-color: #1c2817; color: #fbe454;"
          class="absolute top-3 left-3 sm:top-3.5 sm:left-3.5 z-10 px-2.5 py-1 sm:px-3 rounded-full border border-[#181916]/40 text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider shadow-md">
          {{ $t('home.nb3d_badge') }}
        </span>
        <!-- Logo VINALENS kéo xuống rõ nét trong khung -->
        <div
          style="background-color: #1c2817;"
          class="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-10 px-2 py-1 sm:px-2.5 rounded-xl border border-[#fbe454]/35 shadow-md pointer-events-none">
          <img
            src="/logo-full.png"
            alt="VINALENS"
            class="h-5 sm:h-7 w-auto object-contain block" />
        </div>
        <span
          style="background-color: #1c2817;"
          class="absolute bottom-3 right-3 z-10 px-3.5 py-1.5 rounded-full group-hover:!bg-[#fbe454] text-[#fbe454] group-hover:!text-[#181916] border border-[#fbe454]/50 text-[11px] sm:text-xs font-extrabold transition-colors whitespace-nowrap shadow-md">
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
