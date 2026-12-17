<!--app/pages/index.vue-->
<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const { name } = useAppConfig().site;
const { canPublish } = useAccountRole();

const { t } = useI18n();

const tabs = computed(() => [
  { key: '', label: 'FOR YOU' },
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
  const tabMatch = tabs.value.find((t) => t.key === category);
  let title = '';
  if (category === 'about-us') title = 'About Us';
  else if (tabMatch && tabMatch.key) title = tabMatch.label;
  else if (category) title = category;
  if (q) title = `Tìm kiếm "${q}"`;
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

async function fetchPosts() {
  if (activeTabKey.value === 'about-us') return;
  isLoading.value = true;
  try {
    const response = await $fetch('/api/products', {
      query: variables.value,
    });
    const nodes = response.products.nodes;
    productsData.value = variables.value.field === 'RANDOM' ? shuffleArray(nodes) : nodes;
    hasFetched.value = true;
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  if (route.query.category === 'about-us') {
    router.replace(localePath('/b2b#about-us'));
    return;
  }
  fetchPosts();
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
          <button type="button" @click="clearFilter" class="hover:opacity-75 ml-0.5 flex-shrink-0" aria-label="Xoá lọc">✕</button>
        </div>
      </div>

      <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        <NuxtLink
          :to="localePath('/b2b')"
          class="md:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition-colors shadow-sm active:scale-95">
          <span>Cửa hàng B2B</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/lens')"
          class="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#efefef] hover:bg-[#e2e2df] dark:bg-[#1e1e1e] dark:hover:bg-[#2a2a2a] text-xs font-bold text-neutral-800 dark:text-neutral-200 transition-colors">
          <span>Bản đồ 6 vùng</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <ButtonSortBy />
      </div>
    </div>

    <!-- Thanh gộp For Brands B2B + Mùa Tiệc Ninh Bình 3D (tiết kiệm không gian) -->
    <div class="mb-5 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
      <div class="lg:col-span-6 rounded-2xl bg-gradient-to-r from-[#233318] via-[#3f572c] to-[#54713d] text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
        <div class="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 min-w-0">
          <span class="self-start sm:self-auto px-2.5 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] text-[10px] font-black uppercase tracking-wider flex-shrink-0">
            For Brands · B2B
          </span>
          <p class="text-xs sm:text-[13px] font-medium text-white/95 leading-snug">
            Kể chuyện thương hiệu 34 tỉnh — Từ <strong>0đ</strong> đến <strong>19,9tr+</strong>
          </p>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <NuxtLink
            :to="localePath('/b2b#packages')"
            class="px-3.5 py-1.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-[11px] sm:text-xs font-extrabold transition active:scale-95 whitespace-nowrap">
            Xem 5 gói B2B →
          </NuxtLink>
        </div>
      </div>

      <NuxtLink
        :to="localePath('/lens?view=ninh-binh-3d')"
        class="lg:col-span-6 group rounded-2xl bg-gradient-to-r from-[#161e14] via-[#212d1d] to-[#2d4026] border border-[#fbe454]/30 hover:border-[#fbe454]/70 text-white px-4 py-2.5 flex items-center justify-between gap-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-11 h-11 rounded-xl overflow-hidden flex-shrink-0 border border-[#fbe454]/40 bg-[#111]">
            <img
              src="/images/atlas/ninh-binh-01.jpg"
              alt="Mùa Tiệc Ninh Bình 3D"
              class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-full bg-[#fbe454]/20 text-[#fbe454] text-[10px] font-black uppercase tracking-wider">
                Spotlight 3D
              </span>
              <span class="text-xs sm:text-[13px] font-extrabold text-white truncate">
                Mùa Tiệc Ninh Bình
              </span>
            </div>
            <p class="text-[11px] sm:text-xs text-white/75 truncate mt-0.5">
              Bay từ bản đồ 2D xuống địa hình Cố đô 3D &amp; điểm hẹn đối tác
            </p>
          </div>
        </div>
        <span class="px-3.5 py-1.5 rounded-full bg-white/10 group-hover:bg-[#fbe454] group-hover:text-[#1c2b12] text-[#fbe454] text-[11px] sm:text-xs font-extrabold transition-colors whitespace-nowrap flex-shrink-0">
          Mở Map 3D →
        </span>
      </NuxtLink>
    </div>

    <!-- Tab About Us (Official VINALENS Hero Banner Format) -->
    <Transition name="vl-tab-switch" mode="out-in">
      <div v-if="activeTabKey === 'about-us'" key="about-us" class="max-w-5xl mx-auto py-4 vl-hero-enter">
      <div class="rounded-[28px] sm:rounded-[32px] bg-[#fbfbf9] dark:bg-[#1a1a1a] border border-[#e5e5e0] dark:border-white/[0.08] p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
        <div class="overflow-hidden rounded-2xl sm:rounded-[24px] bg-[#54713d] shadow-md">
          <img
            src="/about-banner.jpg"
            alt="VINALENS - Local Stories, Through A Brand Lens"
            class="w-full h-auto aspect-[16/9] object-cover block" />
        </div>

        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 px-1">
          <div class="space-y-2.5 max-w-2xl">
            <span class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">
              240 Ảnh 720p–4K · 6 Vùng · 34 Tỉnh Thành
            </span>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white leading-tight">
              Khám phá du lịch và văn hoá Việt Nam qua từng khung hình thật.
            </h1>
            <p class="text-sm sm:text-base text-[#33332e] dark:text-neutral-300 leading-relaxed">
              VINALENS lưu giữ bản đồ 34 tỉnh thành sau sáp nhập, 180 góc ảnh cảnh đẹp và 60 lễ hội đặc sắc 6 vùng miền theo bố cục ghim ảnh trực quan.
            </p>
          </div>
          <div class="flex flex-wrap gap-3 flex-shrink-0">
            <NuxtLink
              :to="localePath('/lens')"
              class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-sm font-bold transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d] focus-visible:ring-offset-2">
              Mở bản đồ 6 vùng
            </NuxtLink>
            <NuxtLink
              v-if="canPublish"
              :to="localePath('/create')"
              class="px-5 py-2.5 rounded-full bg-[#e5e5e0] hover:bg-[#dadad3] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#111111] dark:text-white text-sm font-bold transition-colors active:scale-95">
              Đăng ảnh chia sẻ
            </NuxtLink>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#e5e5e0] dark:border-white/[0.08]">
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#54713d] dark:text-[#8fb573] mb-1.5">Bản đồ 34 tỉnh tương tác</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              Bấm trực tiếp từng tỉnh để xem bộ ảnh thật, thời điểm đẹp nhất, khí hậu và cách di chuyển.
            </p>
          </div>
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#54713d] dark:text-[#8fb573] mb-1.5">Bộ sưu tập &amp; Ghi chú</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              Lưu lại các điểm đến yêu thích, tự đăng nhiều ảnh và tuỳ chỉnh bộ lọc màu sắc riêng.
            </p>
          </div>
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#54713d] dark:text-[#8fb573] mb-1.5">60 Lễ hội 6 vùng miền</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              Cập nhật những mùa lễ hội, làng nghề và sự kiện văn hoá đặc sắc dọc khắp dải đất Việt.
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
        class="columns-2 md:columns-3 xl:columns-4 gap-3.5 sm:gap-4 lg:gap-5">
        <ProductCard :products="products" />
      </div>

      <ProductsEmpty v-else :key="'empty-' + activeTabKey" />
    </Transition>
  </div>
</template>
