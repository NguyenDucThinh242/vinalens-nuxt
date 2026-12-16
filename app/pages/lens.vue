<!--app/pages/lens.vue-->
<script setup lang="ts">
import { VIETNAM_REGIONS, findProvinceBySlug } from '~/data/vietnamRegions';

const localePath = useLocalePath();

useHead({
  title: 'Lens - Khám phá 34 Tỉnh Thành Việt Nam',
});

const selectedProvinceSlug = ref('da-nang');
const selectedRegionIndex = ref(3);
const provinceSearch = ref('');
const activePreviewIndex = ref(0);
const allPosts = ref<any[]>([]);

onMounted(async () => {
  const res: any = await $fetch('/api/products');
  allPosts.value = res.products.nodes || [];
});

const selectedInfo = computed(
  () => findProvinceBySlug(selectedProvinceSlug.value) || {
    region: VIETNAM_REGIONS[selectedRegionIndex.value] || VIETNAM_REGIONS[0]!,
    province: (VIETNAM_REGIONS[selectedRegionIndex.value] || VIETNAM_REGIONS[0]!).provinces[0]!,
  }
);

const currentRegion = computed(() => selectedInfo.value.region);
const currentProvince = computed(() => selectedInfo.value.province);

watch(selectedProvinceSlug, (slug) => {
  activePreviewIndex.value = 0;
  const hit = findProvinceBySlug(slug);
  if (hit) {
    selectedRegionIndex.value = hit.region.index;
  }
});

const selectRegion = (idx: number) => {
  selectedRegionIndex.value = idx;
  const reg = VIETNAM_REGIONS[idx];
  if (reg && !reg.provinces.some((p) => p.slug === selectedProvinceSlug.value)) {
    selectedProvinceSlug.value = reg.provinces[0]?.slug || 'ha-noi';
  }
};

const displayedProvinces = computed(() => {
  const q = provinceSearch.value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

  if (q) {
    return VIETNAM_REGIONS.flatMap((r) =>
      r.provinces.map((p) => ({ ...p, regionName: r.name, regionIndex: r.index }))
    ).filter((p) =>
      p.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .includes(q)
    );
  }
  const reg = VIETNAM_REGIONS[selectedRegionIndex.value] || VIETNAM_REGIONS[0]!;
  return reg.provinces.map((p) => ({ ...p, regionName: reg.name, regionIndex: reg.index }));
});

const provincePosts = computed(() => {
  const target = currentProvince.value.name.toLowerCase();
  return allPosts.value.filter(
    (p) =>
      (p.province || '').toLowerCase() === target ||
      (p.location || '').toLowerCase().includes(target)
  );
});

const provinceGallery = computed(() => {
  const fromPosts = provincePosts.value.map((p) => p.image?.sourceUrl).filter(Boolean);
  const base = currentProvince.value.galleryImages || [currentProvince.value.image];
  const merged = Array.from(new Set([...base, ...fromPosts]));
  return merged.slice(0, 6);
});

const heroImage = computed(
  () => provinceGallery.value[activePreviewIndex.value] || provinceGallery.value[0] || currentProvince.value.image
);
</script>

<template>
  <div class="max-w-screen-2xl mx-auto px-3 lg:px-6 py-4">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <!-- Cột trái: Bản đồ 34 tỉnh bấm trực tiếp + bộ lọc vùng & danh sách tỉnh -->
      <div class="lg:col-span-5 rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-5 flex flex-col justify-between shadow-sm">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-800 dark:text-red-400">
              <UIcon name="i-iconamoon-location-pin-fill" size="16" />
              <span>BẢN ĐỒ 34 TỈNH / THÀNH</span>
            </div>
            <span class="px-2.5 py-0.5 rounded-full bg-[#f5b301]/20 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
              {{ currentProvince.name }}
            </span>
          </div>

          <div class="rounded-2xl bg-[#fbf6f1] dark:bg-neutral-950/80 p-3 border border-neutral-200/50 dark:border-neutral-800">
            <VietnamMapSvg v-model="selectedProvinceSlug" :active-region="selectedRegionIndex" />
          </div>
        </div>

        <!-- Chọn nhanh vùng để thu gọn danh sách tỉnh + ô tìm nhanh -->
        <div class="mt-4 space-y-3">
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              v-for="reg in VIETNAM_REGIONS"
              :key="reg.slug"
              type="button"
              @click="selectRegion(reg.index)"
              :class="[
                'px-2.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition',
                selectedRegionIndex === reg.index && !provinceSearch
                  ? 'bg-[#53713a] text-white shadow-sm'
                  : 'bg-[#f4efe9] text-neutral-700 hover:bg-[#ebe3da] dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700',
              ]">
              {{ reg.name }}
            </button>
          </div>

          <input
            v-model="provinceSearch"
            type="search"
            placeholder="Tìm nhanh tỉnh/thành trong 34 tỉnh…"
            aria-label="Tìm nhanh tỉnh thành"
            class="w-full h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#53713a]" />

          <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
            <button
              v-for="prov in displayedProvinces"
              :key="prov.slug"
              type="button"
              @click="selectedProvinceSlug = prov.slug"
              :class="[
                'px-3 py-1.5 rounded-full text-xs font-bold transition active:scale-95',
                selectedProvinceSlug === prov.slug
                  ? 'bg-[#8b1d1d] text-white shadow-sm'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700',
              ]">
              {{ prov.name }}
            </button>
          </div>
        </div>
      </div>

      <!-- Cột phải: Toàn bộ thông tin + 5-6 ảnh thực tế của ĐÚNG TỈNH đang chọn -->
      <div class="lg:col-span-7 rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-5 flex flex-col justify-between shadow-sm">
        <div class="space-y-2.5">
          <div class="relative overflow-hidden rounded-2xl aspect-[16/8] bg-neutral-100 dark:bg-neutral-800 group">
            <img
              :src="heroImage"
              :alt="currentProvince.name"
              class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
            <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-bold backdrop-blur-sm">
              {{ currentProvince.name }} · {{ activePreviewIndex + 1 }}/{{ provinceGallery.length }} ảnh
            </span>
          </div>

          <div class="grid grid-cols-4 sm:grid-cols-5 gap-2">
            <button
              v-for="(img, idx) in provinceGallery"
              :key="img"
              type="button"
              @click="activePreviewIndex = idx"
              :aria-label="`Xem ảnh ${idx + 1} của ${currentProvince.name}`"
              :class="[
                'overflow-hidden rounded-xl aspect-[4/3] bg-neutral-100 dark:bg-neutral-800 border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b301]',
                activePreviewIndex === idx
                  ? 'border-[#f5b301] scale-[0.98]'
                  : 'border-transparent opacity-80 hover:opacity-100',
              ]">
              <img :src="img" :alt="`${currentProvince.name} ${idx + 1}`" class="w-full h-full object-cover" />
            </button>
          </div>
        </div>

        <div class="pt-5">
          <div class="flex flex-wrap items-center gap-2 mb-1.5">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#53713a]/15 text-[#53713a] dark:bg-[#53713a]/30 dark:text-[#a3c585]">
              {{ currentRegion.name }}
            </span>
            <span class="text-xs text-neutral-500 dark:text-neutral-400">
              Thời điểm đẹp: <strong class="text-neutral-700 dark:text-neutral-200">{{ currentProvince.bestTime }}</strong>
            </span>
          </div>

          <h1 class="text-2xl lg:text-3xl font-black text-neutral-900 dark:text-white">{{ currentProvince.name }}</h1>
          <p class="text-sm text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed">
            {{ currentProvince.tagline }} {{ currentProvince.about }}
          </p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
            <div
              v-for="h in currentProvince.highlights.slice(0, 2)"
              :key="h.name"
              class="rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 p-3 border border-neutral-200/70 dark:border-neutral-700/70">
              <div class="text-xs font-bold text-neutral-900 dark:text-white">{{ h.name }}</div>
              <div class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-2">{{ h.desc }}</div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t border-neutral-200 dark:border-neutral-800">
            <span class="text-xs text-neutral-500 dark:text-neutral-400">
              {{ provincePosts.length || provinceGallery.length }} ảnh ghim của {{ currentProvince.name }}
            </span>
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink
                :to="localePath(`/?province=${encodeURIComponent(currentProvince.name)}`)"
                class="px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-bold transition">
                Xem lưới ảnh {{ currentProvince.name }}
              </NuxtLink>
              <NuxtLink
                :to="localePath(`/provinces/${currentProvince.slug}`)"
                class="px-4 py-2 rounded-full bg-[#8b1d1d] hover:bg-red-700 text-white text-xs font-bold transition flex items-center gap-1">
                <span>Hướng dẫn du lịch {{ currentProvince.name }}</span>
                <span aria-hidden="true">→</span>
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
