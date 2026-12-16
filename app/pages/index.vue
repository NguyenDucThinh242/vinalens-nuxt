<!--app/pages/index.vue-->
<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const { name } = useAppConfig().site;

useHead(() => {
  const q = typeof route.query.q === 'string' ? route.query.q : undefined;
  const category = typeof route.query.category === 'string' ? route.query.category : undefined;
  let title = '';
  if (category === 'about-us') title = 'About Us';
  else if (category) title = category;
  if (q) title = `Tìm kiếm "${q}"`;
  return {
    title,
    ogTitle: title || name,
  };
});

const tabs = [
  { key: '', label: 'FOR YOU' },
  { key: 'van-hoa', label: 'Bản tin văn hoá' },
  { key: 'su-kien', label: 'Sự kiện nổi bật' },
  { key: 'about-us', label: 'About Us' },
];

const productsData = ref<any[]>([]);
const isLoading = ref(false);
const hasFetched = ref(false);

const activeTabKey = computed(() => {
  const cat = route.query.category?.toString() || '';
  if (cat === 'van-hoa' || cat === 'su-kien' || cat === 'about-us') return cat;
  return '';
});

const activeRegionOrProvince = computed(() => {
  const cat = route.query.category?.toString() || '';
  const prov = route.query.province?.toString() || '';
  if (prov) return prov;
  if (cat && cat !== 'van-hoa' && cat !== 'su-kien' && cat !== 'about-us') return cat;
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

onMounted(fetchPosts);
watch(() => route.query, fetchPosts);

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
            'px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full font-bold text-xs sm:text-sm whitespace-nowrap transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e60023]',
            activeTabKey === tab.key && !activeRegionOrProvince
              ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
              : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 hover:text-neutral-900 dark:hover:text-white',
          ]">
          {{ tab.label }}
        </button>

        <div
          v-if="activeRegionOrProvince"
          class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#e60023] text-white text-xs font-bold whitespace-nowrap max-w-full">
          <span class="truncate">{{ activeRegionOrProvince }}</span>
          <button type="button" @click="clearFilter" class="hover:opacity-75 ml-0.5 flex-shrink-0" aria-label="Xoá lọc">✕</button>
        </div>
      </div>

      <div v-if="activeTabKey !== 'about-us'" class="flex items-center gap-2 flex-shrink-0">
        <NuxtLink
          :to="localePath('/lens')"
          class="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#efefef] hover:bg-[#e2e2df] dark:bg-[#1e1e1e] dark:hover:bg-[#2a2a2a] text-xs font-bold text-neutral-800 dark:text-neutral-200 transition-colors">
          <span>Bản đồ 6 vùng</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <ButtonSortBy />
      </div>
    </div>

    <!-- Tab About Us -->
    <div v-if="activeTabKey === 'about-us'" class="max-w-4xl mx-auto py-4">
      <div class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-10 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src="/logo-icon.png"
            alt="VINALENS"
            class="w-20 h-20 rounded-full object-cover border-2 border-[#53713a] shadow-sm flex-shrink-0 bg-white" />
          <div>
            <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[#53713a]/15 text-[#53713a] dark:bg-[#53713a]/30 dark:text-[#a3c585] mb-2">
              VỀ CHÚNG TÔI · ABOUT US
            </span>
            <h1 class="text-2xl lg:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
              VINALENS — Khám phá Du lịch &amp; Văn hoá Việt Nam
            </h1>
            <p class="text-sm text-neutral-600 dark:text-neutral-300 mt-1">
              Local Stories Through A Travel Lens — Nền tảng lưu giữ và chia sẻ khoảnh khắc 6 vùng, 34 tỉnh thành Việt Nam theo phong cách ghim ảnh trực quan.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <img src="/images/provinces/tuyen-quang-02.jpg" alt="Sông Nho Quế" class="w-full h-28 sm:h-36 object-cover rounded-2xl" />
          <img src="/images/provinces/hue-01.jpg" alt="Cố đô Huế" class="w-full h-28 sm:h-36 object-cover rounded-2xl" />
          <img src="/images/provinces/an-giang-01.jpg" alt="Phú Quốc" class="w-full h-28 sm:h-36 object-cover rounded-2xl" />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 p-5 border border-neutral-200/70 dark:border-neutral-700">
            <div class="text-lg font-extrabold text-[#53713a] dark:text-[#a3c585] mb-1">6 Vùng &amp; 34 Tỉnh</div>
            <p class="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              Tra cứu trực quan từ bản đồ Việt Nam tương tác, đi sâu tới từng tỉnh thành với gợi ý thời điểm đẹp nhất, khí hậu và cách di chuyển.
            </p>
          </div>
          <div class="rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 p-5 border border-neutral-200/70 dark:border-neutral-700">
            <div class="text-lg font-extrabold text-[#f5b301] mb-1">Cộng đồng Ghim ảnh</div>
            <p class="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              Mỗi thành viên có thể tự tải nhiều ảnh lên, chọn hiệu ứng màu sắc phù hợp và lưu lại bộ sưu tập địa điểm yêu thích trên mọi thiết bị.
            </p>
          </div>
          <div class="rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 p-5 border border-neutral-200/70 dark:border-neutral-700">
            <div class="text-lg font-extrabold text-red-700 dark:text-red-400 mb-1">Văn hoá &amp; Sự kiện</div>
            <p class="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              Tổng hợp các bản tin di sản, làng nghề truyền thống và lễ hội nổi bật trên khắp dải đất hình chữ S.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-3 pt-2">
          <NuxtLink
            :to="localePath('/lens')"
            class="px-5 py-2.5 rounded-full bg-[#53713a] hover:bg-[#445e2f] text-white text-xs font-bold transition">
            Mở Bản đồ 6 vùng Việt Nam →
          </NuxtLink>
          <NuxtLink
            :to="localePath('/create')"
            class="px-5 py-2.5 rounded-full bg-[#f5b301] hover:bg-amber-500 text-white text-xs font-bold transition">
            + Đăng ảnh chia sẻ ngay
          </NuxtLink>
        </div>
      </div>
    </div>

    <div v-else-if="isLoading || !hasFetched" class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
      <ProductsSkeleton />
    </div>

    <div
      v-else-if="!productsEmpty"
      class="columns-2 md:columns-3 xl:columns-4 gap-3 sm:gap-4 lg:gap-5">
      <ProductCard :products="products" />
    </div>

    <ProductsEmpty v-else />
  </div>
</template>
