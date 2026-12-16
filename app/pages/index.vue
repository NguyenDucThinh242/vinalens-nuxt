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

    <!-- Tab About Us (Taste Skill editorial split) -->
    <div v-if="activeTabKey === 'about-us'" class="max-w-5xl mx-auto py-4 vl-hero-enter">
      <div class="rounded-[32px] bg-[#fbfbf9] dark:bg-[#1a1a1a] border border-[#e5e5e0] dark:border-white/[0.08] p-6 sm:p-8 lg:p-12 space-y-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div class="lg:col-span-7 space-y-4">
            <div class="flex items-center gap-3">
              <img
                src="/logo-icon.png"
                alt="VINALENS"
                width="48"
                height="48"
                class="w-12 h-12 rounded-full object-cover border border-[#dadad3] dark:border-neutral-700 bg-white flex-shrink-0" />
              <span class="text-xs font-semibold uppercase tracking-widest text-[#62625b] dark:text-neutral-400">
                240 Ảnh 720p–4K · 6 Vùng · 34 Tỉnh Thành
              </span>
            </div>
            <h1 class="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#111111] dark:text-white leading-[1.15]">
              Khám phá du lịch và văn hoá Việt Nam qua từng khung hình thật.
            </h1>
            <p class="text-base text-[#33332e] dark:text-neutral-300 leading-relaxed max-w-xl">
              VINALENS lưu giữ bản đồ 34 tỉnh thành sau sáp nhập, 180 góc ảnh cảnh đẹp và 60 lễ hội đặc sắc 6 vùng miền theo bố cục ghim ảnh trực quan.
            </p>
            <div class="flex flex-wrap gap-3 pt-2">
              <NuxtLink
                :to="localePath('/lens')"
                class="px-5 py-2.5 rounded-full bg-[#e60023] hover:bg-[#cc001f] text-white text-sm font-bold transition-colors active:scale-95">
                Mở bản đồ 6 vùng
              </NuxtLink>
              <NuxtLink
                :to="localePath('/create')"
                class="px-5 py-2.5 rounded-full bg-[#e5e5e0] hover:bg-[#dadad3] dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[#111111] dark:text-white text-sm font-bold transition-colors active:scale-95">
                Đăng ảnh chia sẻ
              </NuxtLink>
            </div>
          </div>

          <div class="lg:col-span-5 grid grid-cols-2 gap-3">
            <div class="overflow-hidden rounded-2xl aspect-[3/4] bg-[#f6f6f3] dark:bg-neutral-900">
              <img src="/images/provinces/tuyen-quang-02.jpg" alt="Hẻm Tu Sản Đồng Văn" class="w-full h-full object-cover" />
            </div>
            <div class="grid gap-3">
              <div class="overflow-hidden rounded-2xl aspect-[4/3] bg-[#f6f6f3] dark:bg-neutral-900">
                <img src="/images/provinces/hue-01.jpg" alt="Cố đô Huế" class="w-full h-full object-cover" />
              </div>
              <div class="overflow-hidden rounded-2xl aspect-[4/3] bg-[#f6f6f3] dark:bg-neutral-900">
                <img src="/images/festivals/nam-trung-bo-tay-nguyen-01.jpg" alt="Lễ hội pháo hoa Đà Nẵng" class="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#e5e5e0] dark:border-white/[0.08]">
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#111111] dark:text-white mb-1.5">Bản đồ 34 tỉnh tương tác</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              Bấm trực tiếp từng tỉnh để xem bộ ảnh thật, thời điểm đẹp nhất, khí hậu và cách di chuyển.
            </p>
          </div>
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#111111] dark:text-white mb-1.5">Bộ sưu tập &amp; Ghi chú</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              Lưu lại các điểm đến yêu thích, tự đăng nhiều ảnh và tuỳ chỉnh bộ lọc màu sắc riêng.
            </p>
          </div>
          <div class="rounded-2xl bg-white dark:bg-[#111111] p-5 border border-[#e5e5e0] dark:border-white/[0.08]">
            <div class="text-base font-bold text-[#111111] dark:text-white mb-1.5">60 Lễ hội 6 vùng miền</div>
            <p class="text-sm leading-relaxed text-[#62625b] dark:text-neutral-400">
              Cập nhật những mùa lễ hội, làng nghề và sự kiện văn hoá đặc sắc dọc khắp dải đất Việt.
            </p>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="isLoading || !hasFetched" class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
      <ProductsSkeleton />
    </div>

    <div
      v-else-if="!productsEmpty"
      class="columns-2 md:columns-3 xl:columns-4 gap-3.5 sm:gap-4 lg:gap-5">
      <ProductCard :products="products" />
    </div>

    <ProductsEmpty v-else />
  </div>
</template>
