<!--app/pages/lens.vue-->
<script setup lang="ts">
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';
import {
  localizeRegionName,
  localizeRegionHeritageTitle,
  localizeRegionDesc,
  localizeRegionHeritagePoints,
  localizeSector,
} from '~/utils/localeFormat';
import {
  getAllAtlasProvinces,
  getAtlasProvinceBySlug,
  getCuratedAtlasPhotos,
  type AtlasPhotoItem,
  type AtlasThemeKey,
} from '~/data/atlasCatalog';

const localePath = useLocalePath();
const { locale, t } = useI18n();
const route = useRoute();
const router = useRouter();

useHead(() => ({
  title: t('lens.page_title'),
}));

const is3DMode = ref(route.query.view === 'ninh-binh-3d');
watch(
  () => route.query.view,
  (val) => {
    is3DMode.value = val === 'ninh-binh-3d';
  }
);

const open3DInLens = () => {
  is3DMode.value = true;
  router.replace({ query: { ...route.query, view: 'ninh-binh-3d' } });
};

const close3DInLens = () => {
  is3DMode.value = false;
  const q = { ...route.query };
  delete q.view;
  router.replace({ query: q });
};

const allAtlas = getAllAtlasProvinces();
const selectedProvinceSlug = ref('ha-noi');
const selectedRegionIndex = ref(1);
const viewScope = ref<'region' | 'province'>('region');
const activeTheme = ref<AtlasThemeKey>('all');
const provinceSearch = ref('');
const activePreviewIndex = ref(0);

// Hệ ảnh riêng biệt cho Triển lãm 34 Tỉnh/Thành (độc lập hoàn toàn với FOR YOU)
const provincePhotosMap = computed<Record<string, AtlasPhotoItem[]>>(() => {
  const map: Record<string, AtlasPhotoItem[]> = {};
  for (const item of allAtlas) {
    map[item.province.slug] = getCuratedAtlasPhotos(item.province.slug, 5);
  }
  return map;
});

const currentItem = computed(
  () => getAtlasProvinceBySlug(selectedProvinceSlug.value) || allAtlas[0]!
);
const currentRegion = computed(() => currentItem.value.region);
const currentProvince = computed(() => currentItem.value.province);
const currentMeta = computed(() => currentItem.value.meta);

// Tối đa 5 ảnh lấy từ các bài đã hiển thị trên FOR YOU của tỉnh đang chọn
const atlasGallery = computed<AtlasPhotoItem[]>(() => provincePhotosMap.value[currentProvince.value.slug] || []);

const activePhoto = computed<AtlasPhotoItem | null>(
  () => atlasGallery.value[activePreviewIndex.value] || atlasGallery.value[0] || null
);

const heroImage = computed(() => activePhoto.value?.url || null);

const normalizeProv = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

// Lấy danh sách Doanh nghiệp thật đã duyệt từ API (mặc định trống nếu chưa có)
const { data: bizData } = await useFetch<any>('/api/businesses');
const allBusinesses = computed<any[]>(() => bizData.value?.businesses || []);

const matchingBrands = computed(() => {
  if (viewScope.value === 'region') {
    const regionProvNames = new Set(activeRegionObj.value.provinces.map((p) => normalizeProv(p.name)));
    return allBusinesses.value.filter((b) => regionProvNames.has(normalizeProv(b.province || '')));
  }
  const cur = normalizeProv(currentProvince.value.name);
  return allBusinesses.value.filter((b) => normalizeProv(b.province || '') === cur);
});

const activeRegionObj = computed(() => VIETNAM_REGIONS[selectedRegionIndex.value] || VIETNAM_REGIONS[0]!);

const regionGalleryItems = computed(() => {
  const list = activeRegionObj.value.provinces.map((p) => {
    const photos = provincePhotosMap.value[p.slug] || [];
    const first = photos[0];
    return {
      province: p,
      url: first?.url || p.image || `/images/atlas/${p.slug}-01.jpg`,
      landmark: first?.landmark || p.name,
      note: first?.note || p.tagline,
    };
  });
  return list.slice(0, 5);
});

const highlightedProvinces = computed(() => {
  if (activeTheme.value === 'all') return allAtlas;
  return allAtlas.filter((item) => item.meta.themes.includes(activeTheme.value as any));
});

const highlightedSlugs = computed(() => highlightedProvinces.value.map((i) => i.province.slug));

watch(selectedProvinceSlug, (slug) => {
  activePreviewIndex.value = 0;
  const hit = getAtlasProvinceBySlug(slug);
  if (hit) {
    selectedRegionIndex.value = hit.region.index;
  }
});

const selectProvince = (slug: string) => {
  selectedProvinceSlug.value = slug;
  viewScope.value = 'province';
};

watch(activeTheme, (theme) => {
  if (theme !== 'all' && !highlightedSlugs.value.includes(selectedProvinceSlug.value) && highlightedProvinces.value[0]) {
    selectedProvinceSlug.value = highlightedProvinces.value[0].province.slug;
  }
});

const selectRegion = (idx: number) => {
  selectedRegionIndex.value = idx;
  viewScope.value = 'region';
  const reg = VIETNAM_REGIONS[idx];
  if (reg && !reg.provinces.some((p) => p.slug === selectedProvinceSlug.value)) {
    selectedProvinceSlug.value = reg.provinces[0]?.slug || 'ha-noi';
  }
};

const normalizeVi = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

const displayedProvinces = computed(() => {
  const q = normalizeVi(provinceSearch.value);
  if (q) {
    return allAtlas.filter((item) => normalizeVi(item.province.name).includes(q));
  }
  if (activeTheme.value !== 'all') {
    return highlightedProvinces.value;
  }
  return allAtlas.filter((item) => item.region.index === selectedRegionIndex.value);
});

const collectionSpots = computed(() => {
  const list = highlightedProvinces.value;
  return list.slice(0, 12);
});
</script>

<template>
  <div class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-5 lg:px-7 py-4 pb-12">
    <div class="max-w-screen-2xl mx-auto space-y-4">
      <!-- Thanh 6 Vùng miền đẩy lên trên cùng + Toggle 2D/3D trong Lens -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div v-if="!is3DMode" class="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0 pb-0.5 sm:pb-0">
          <button
            v-for="reg in VIETNAM_REGIONS"
            :key="reg.slug"
            type="button"
            @click="provinceSearch = ''; selectRegion(reg.index)"
            :class="[
              'flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition active:scale-95 whitespace-nowrap',
              selectedRegionIndex === reg.index
                ? 'bg-[#54713d] text-white shadow-sm'
                : 'bg-white dark:bg-[#1a1a1a] text-neutral-700 dark:text-neutral-300 border border-black/[0.08] dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800',
            ]">
            {{ localizeRegionName(reg.name, locale) }}
            <span class="opacity-70 ml-1">({{ reg.provinces.length }})</span>
          </button>
        </div>
        <div v-else class="flex items-center justify-center sm:justify-start gap-2">
          <span class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-black tracking-wide">
            {{ $t('lens.mode_3d_badge') }}
          </span>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
          <div class="grid grid-cols-2 sm:inline-flex items-center w-full sm:w-auto p-1 rounded-full bg-white dark:bg-[#1a1a1a] border border-black/[0.08] dark:border-white/10 shadow-sm">
            <button
              type="button"
              @click="close3DInLens"
              :class="[
                'px-3 py-1.5 sm:py-1 rounded-full text-xs font-bold transition text-center whitespace-nowrap',
                !is3DMode
                  ? 'bg-[#54713d] text-white'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white',
              ]">
              {{ $t('lens.tab_34_provinces') }}
            </button>
            <button
              type="button"
              @click="open3DInLens"
              :class="[
                'px-3 py-1.5 sm:py-1 rounded-full text-xs font-bold transition inline-flex items-center justify-center gap-1 whitespace-nowrap',
                is3DMode
                  ? 'bg-[#fbe454] text-[#1c2b12]'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white',
              ]">
              <span>{{ $t('lens.tab_nb_3d') }}</span>
            </button>
          </div>
        </div>
      </div>

      <Transition name="vl-tab-switch" mode="out-in">
        <div
          v-if="is3DMode"
          key="lens-3d"
          class="rounded-[28px] overflow-hidden border border-black/[0.08] dark:border-white/[0.08] shadow-xl bg-[#e8eee3] dark:bg-[#0d110e]">
          <ClientOnly>
            <NinhBinh3DMap :auto-enter3-d="true" :embedded-in-lens="true" @exit-3d="close3DInLens" />
            <template #fallback>
              <div class="w-full h-[calc(100vh-140px)] min-h-[560px] flex flex-col items-center justify-center gap-3 text-neutral-600 dark:text-neutral-300">
                <div class="w-10 h-10 rounded-full border-4 border-[#54713d] border-t-[#fbe454] animate-spin" />
                <p class="text-sm font-bold">{{ $t('lens.loading_3d') }}</p>
              </div>
            </template>
          </ClientOnly>
        </div>

        <div v-else key="lens-2d" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 space-y-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#8fb573]">
              <span>{{ $t('lens.digital_map_heading') }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                @click="open3DInLens"
                class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-[11px] font-extrabold shadow-sm transition active:scale-95">
                <span>{{ $t('lens.tab_nb_3d') }}</span>
                <span aria-hidden="true">→</span>
              </button>
              <span class="px-3 py-1 rounded-full bg-[#54713d]/15 text-[#3c4d1f] dark:bg-[#fbe454]/20 dark:text-[#fbe454] text-[11px] font-extrabold">
                {{ viewScope === 'region' ? localizeRegionName(activeRegionObj.name, locale) : currentProvince.name }}
              </span>
            </div>
          </div>

          <VietnamMapSvg
            :model-value="viewScope === 'province' ? selectedProvinceSlug : ''"
            :active-region="selectedRegionIndex"
            :active-theme="activeTheme"
            :highlighted-slugs="highlightedSlugs"
            :province-photos-map="provincePhotosMap"
            @update:model-value="selectProvince"
            @open-ninh-binh-3d="open3DInLens" />

          <!-- Tìm nhanh tỉnh trong vùng / toàn quốc -->
          <div class="space-y-2.5">
            <input
              v-model="provinceSearch"
              type="search"
              :placeholder="$t('lens.quick_search_placeholder')"
              :aria-label="$t('lens.quick_search_placeholder')"
              class="w-full h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#54713d]" />

            <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
              <button
                v-for="item in displayedProvinces"
                :key="item.province.slug"
                type="button"
                @click="selectProvince(item.province.slug)"
                :class="[
                  'px-3 py-1.5 rounded-full text-xs font-bold transition active:scale-95',
                  viewScope === 'province' && selectedProvinceSlug === item.province.slug
                    ? 'bg-[#54713d] text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700',
                ]">
                {{ item.province.name }}
              </button>
            </div>
          </div>
        </div>

        <!-- CỘT PHẢI: Tổng quan cả Vùng (khi bấm Vùng) HOẶC Chi tiết 1 Tỉnh (khi bấm Tỉnh) -->
        <div class="lg:col-span-7 space-y-5">
          <!-- CHẾ ĐỘ XEM TỔNG QUAN VÙNG (1 ảnh lớn + 4 ảnh nhỏ đại diện + mô tả vùng + các tỉnh + SMEs vùng) -->
          <div
            v-if="viewScope === 'region'"
            class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden shadow-sm p-4 sm:p-6 space-y-5">
            <div v-if="regionGalleryItems.length" class="space-y-2.5">
              <!-- Ảnh lớn đầu vùng -->
              <button
                type="button"
                @click="selectProvince(regionGalleryItems[0]!.province.slug)"
                class="group relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-neutral-900 text-left block">
                <img
                  :src="regionGalleryItems[0]!.url"
                  :alt="regionGalleryItems[0]!.province.name"
                  class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div class="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                  <div>
                    <span class="px-2.5 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] text-[10px] font-black uppercase">
                      {{ regionGalleryItems[0]!.province.name }}
                    </span>
                    <div class="text-sm sm:text-base font-extrabold mt-1">{{ regionGalleryItems[0]!.landmark }}</div>
                  </div>
                  <span class="text-xs font-bold text-[#fbe454]">{{ $t('lens.view_province') }}</span>
                </div>
              </button>

              <!-- 4 ảnh đại diện các tỉnh trong vùng (2x2) -->
              <div v-if="regionGalleryItems.length > 1" class="grid grid-cols-2 gap-2.5">
                <button
                  v-for="item in regionGalleryItems.slice(1, 5)"
                  :key="item.province.slug"
                  type="button"
                  @click="selectProvince(item.province.slug)"
                  class="group relative aspect-[16/10] rounded-2xl overflow-hidden bg-neutral-900 text-left">
                  <img
                    :src="item.url"
                    :alt="item.province.name"
                    class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div class="absolute bottom-2.5 left-3 right-3 text-white">
                    <div class="text-xs font-extrabold text-[#fbe454]">{{ item.province.name }}</div>
                    <div class="text-[11px] font-semibold line-clamp-1">{{ item.landmark }}</div>
                  </div>
                </button>
              </div>
            </div>

            <!-- Giới thiệu tổng quan Vùng -->
            <div class="space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
                    {{ localizeRegionHeritageTitle(activeRegionObj.slug, activeRegionObj.heritageTitle, locale) }} · {{ $t('lens.provinces_count', { count: activeRegionObj.provinces.length }) }}
                  </div>
                  <h2 class="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white tracking-tight mt-0.5">
                    {{ localizeRegionName(activeRegionObj.name, locale) }}
                  </h2>
                </div>
                <NuxtLink
                  :to="localePath(`/regions/${activeRegionObj.slug}`)"
                  class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition">
                  {{ $t('lens.view_region_detail') }}
                </NuxtLink>
              </div>

              <p class="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {{ localizeRegionDesc(activeRegionObj.slug, activeRegionObj.desc, locale) }}
              </p>

              <ul v-if="activeRegionObj.heritagePoints?.length" class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <li
                  v-for="(pt, i) in localizeRegionHeritagePoints(activeRegionObj.slug, activeRegionObj.heritagePoints, locale)"
                  :key="i"
                  class="rounded-xl bg-[#f7f6f1] dark:bg-neutral-800/60 p-3 text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed">
                  ✦ {{ pt }}
                </li>
              </ul>

              <div class="pt-2">
                <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                  {{ $t('lens.provinces_in_region', { region: localizeRegionName(activeRegionObj.name, locale) }) }}
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="p in activeRegionObj.provinces"
                    :key="p.slug"
                    type="button"
                    @click="selectProvince(p.slug)"
                    class="px-3 py-1.5 rounded-full bg-[#f4f1ea] hover:bg-[#54713d] hover:text-white dark:bg-neutral-800 dark:hover:bg-[#54713d] text-xs font-bold text-neutral-800 dark:text-neutral-200 transition">
                    {{ p.name }} →
                  </button>
                </div>
              </div>
            </div>

            <div
              v-if="matchingBrands.length > 0"
              class="rounded-2xl border border-[#54713d]/35 dark:border-[#fbe454]/35 bg-[#f7f6f1] dark:bg-[#1f261b]/85 p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
                  {{ $t('lens.regional_partners', { region: localizeRegionName(activeRegionObj.name, locale), count: matchingBrands.length }) }}
                </div>
                <NuxtLink :to="localePath('/business')" class="text-xs font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
                  {{ $t('business.directory_title') }} →
                </NuxtLink>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <NuxtLink
                  v-for="brand in matchingBrands"
                  :key="brand.slug"
                  :to="localePath(`/business/${brand.slug}`)"
                  class="group flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-black/[0.07] dark:border-white/10 hover:border-[#54713d] transition">
                  <img
                    v-if="brand.cover_url || brand.logo_url"
                    :src="brand.cover_url || brand.logo_url"
                    :alt="brand.name"
                    class="w-14 h-12 rounded-lg object-cover flex-shrink-0" />
                  <div class="min-w-0">
                    <div class="text-[10px] font-extrabold text-[#54713d] dark:text-[#fbe454] uppercase truncate">{{ brand.province }}</div>
                    <div class="text-xs font-extrabold text-neutral-900 dark:text-white truncate">{{ brand.name }}</div>
                    <div class="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">{{ localizeSector(brand.sector, locale) }}</div>
                  </div>
                </NuxtLink>
              </div>
            </div>
          </div>

          <div v-else class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/[0.08] overflow-hidden shadow-sm">
            <div class="px-4 sm:px-5 pt-3 flex items-center justify-between">
              <button
                type="button"
                @click="viewScope = 'region'"
                class="text-xs font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
                {{ $t('lens.back_to_region', { region: localizeRegionName(activeRegionObj.name, locale) }) }}
              </button>
            </div>
            <div class="relative aspect-[16/8] bg-[#16291c] overflow-hidden">
              <img
                v-if="heroImage"
                :src="heroImage"
                :alt="activePhoto?.landmark || currentProvince.name"
                class="w-full h-full object-cover transition-transform duration-500" />
              <div
                v-else
                class="w-full h-full flex flex-col items-center justify-center text-center px-6 bg-gradient-to-br from-[#192c1e] via-[#274028] to-[#3c5631] text-white/85">
                <div class="text-sm font-extrabold text-[#fbe454]">{{ $t('atlas.no_photos') }}</div>
                <p class="text-xs text-white/75 mt-1 max-w-md">{{ $t('atlas.no_photos_hint') }}</p>
              </div>
              <div class="absolute inset-0 bg-gradient-to-t from-[#101f15]/95 via-[#101f15]/30 to-transparent pointer-events-none"></div>

              <div class="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                <span class="px-3 py-1 rounded-full bg-black/55 text-[#fbe454] text-[11px] font-extrabold backdrop-blur-md">
                  {{ localizeRegionName(currentRegion.name, locale) }} · {{ atlasGallery.length ? $t('lens.photos_count', { current: activePreviewIndex + 1, total: atlasGallery.length }) : $t('lens.zero_photos') }}
                </span>
                <span class="px-2.5 py-1 rounded-full bg-black/55 text-white/90 text-[11px] font-semibold backdrop-blur-md">
                  {{ currentMeta.geoCoords }}
                </span>
              </div>

              <div class="absolute bottom-4 left-5 right-5 text-white">
                <div class="text-[11px] uppercase tracking-widest text-[#fbe454] font-bold">
                  {{ currentMeta.identitySlogan }}
                </div>
                <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                  {{ currentProvince.name }}
                </h1>
              </div>
            </div>

            <!-- Thanh Note của bài ảnh FOR YOU đang chọn -->
            <div
              v-if="activePhoto"
              class="px-4 sm:px-5 py-3.5 bg-[#f4f1ea] dark:bg-[#1e271a] border-b border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-full bg-[#54713d] text-white text-[10px] font-extrabold uppercase tracking-wider flex-shrink-0">
                    {{ $t('atlas.spot_badge', { num: activePreviewIndex + 1 }) }}
                  </span>
                  <h2 class="text-sm sm:text-base font-extrabold text-neutral-900 dark:text-white truncate">
                    {{ activePhoto.landmark }}
                  </h2>
                </div>
                <p class="text-xs text-neutral-700 dark:text-neutral-300 mt-1 leading-relaxed">
                  {{ activePhoto.note }}
                </p>
              </div>
              <span class="text-[10px] font-semibold text-[#54713d] dark:text-[#fbe454] whitespace-nowrap flex-shrink-0">
                {{ $t('atlas.from_for_you') }}
              </span>
            </div>

            <!-- Dải thumbnail & Doanh nghiệp hợp tác (chỉ hiện SME khi tỉnh có doanh nghiệp thật) -->
            <div class="p-4 sm:p-5 space-y-4">
              <!-- Khối Doanh nghiệp hợp tác nổi bật lên trên khi tỉnh có SMEs -->
              <div
                v-if="matchingBrands.length > 0"
                class="rounded-2xl border border-[#54713d]/35 dark:border-[#fbe454]/35 bg-[#f7f6f1] dark:bg-[#1f261b]/85 p-4 space-y-3 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
                    ✨ {{ $t('business.local_heading', { province: currentProvince.name }) }} ({{ matchingBrands.length }})
                  </div>
                  <NuxtLink
                    :to="localePath('/business')"
                    class="text-xs font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
                    {{ $t('business.directory_title') }} →
                  </NuxtLink>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <NuxtLink
                    v-for="brand in matchingBrands"
                    :key="brand.slug"
                    :to="localePath(`/business/${brand.slug}`)"
                    class="group flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-black/[0.07] dark:border-white/10 hover:border-[#54713d] dark:hover:border-[#fbe454] transition">
                    <img
                      v-if="brand.cover_url || brand.logo_url"
                      :src="brand.cover_url || brand.logo_url"
                      :alt="brand.name"
                      class="w-14 h-12 rounded-lg object-cover flex-shrink-0 group-hover:scale-105 transition-transform duration-300" />
                    <div v-else class="w-14 h-12 rounded-lg bg-[#54713d] text-[#fbe454] flex items-center justify-center font-black text-xs flex-shrink-0">
                      {{ brand.name.slice(0, 2).toUpperCase() }}
                    </div>
                    <div class="min-w-0">
                      <div class="text-[10px] font-extrabold text-[#54713d] dark:text-[#fbe454] uppercase truncate">
                        {{ localizeSector(brand.sector, locale) }}
                      </div>
                      <div class="text-xs font-extrabold text-neutral-900 dark:text-white truncate">
                        {{ brand.name }}
                      </div>
                      <div class="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {{ brand.address || brand.province }}
                      </div>
                    </div>
                  </NuxtLink>
                </div>
              </div>

              <div v-if="atlasGallery.length" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  v-for="(item, idx) in atlasGallery"
                  :key="item.url + idx"
                  type="button"
                  @click="activePreviewIndex = idx"
                  :aria-label="`Xem ${item.landmark}`"
                  :class="[
                    'group text-left overflow-hidden rounded-xl bg-[#f7f6f1] dark:bg-neutral-800/80 border-2 transition flex flex-col',
                    activePreviewIndex === idx
                      ? 'border-[#54713d] dark:border-[#fbe454] shadow-sm'
                      : 'border-transparent hover:border-[#54713d]/40 opacity-85 hover:opacity-100',
                  ]">
                  <div class="aspect-[16/10] w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                    <img :src="item.url" :alt="item.landmark" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div class="p-2 space-y-0.5 flex-1">
                    <div class="text-[11px] font-extrabold text-neutral-900 dark:text-white line-clamp-1 leading-tight">
                      {{ item.landmark }}
                    </div>
                    <p class="text-[10px] text-neutral-600 dark:text-neutral-300 line-clamp-2 leading-snug">
                      {{ item.note }}
                    </p>
                  </div>
                </button>
              </div>
              <div
                v-else
                class="rounded-2xl border border-dashed border-[#54713d]/35 bg-[#f7f6f1] dark:bg-neutral-800/50 p-5 text-center space-y-1">
                <div class="text-xs font-extrabold text-neutral-800 dark:text-white">{{ $t('atlas.no_photos') }}</div>
                <p class="text-[11px] text-neutral-500 dark:text-neutral-400">{{ $t('atlas.no_photos_hint') }}</p>
              </div>

              <!-- 2 Cột Thông tin: Tổng quan địa phương & Ý nghĩa văn hoá -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/60 p-4 space-y-1.5">
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#8fb573]">
                    {{ $t('lens.identity_geography') }}
                  </div>
                  <p class="text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                    {{ currentProvince.about }}
                  </p>
                </div>
                <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/60 p-4 space-y-1.5">
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#8fb573]">
                    {{ $t('lens.cultural_meaning') }}
                  </div>
                  <p class="text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                    {{ currentMeta.culturalMeaning }}
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <div class="flex flex-wrap items-center gap-2">
                  <NuxtLink
                    :to="localePath(`/provinces/${currentProvince.slug}`)"
                    class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-extrabold transition active:scale-95 flex items-center gap-1.5">
                    <span>{{ $t('lens.open_7_spaces', { province: currentProvince.name }) }}</span>
                    <span aria-hidden="true">→</span>
                  </NuxtLink>
                  <NuxtLink
                    v-if="matchingBrands.length"
                    :to="localePath(`/business/${matchingBrands[0]!.slug}`)"
                    class="px-4 py-2.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold transition">
                    {{ $t('lens.businesses_in_province', { count: matchingBrands.length, province: currentProvince.name }) }}
                  </NuxtLink>
                </div>
                <span class="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {{ $t('lens.best_season') }} <strong>{{ currentProvince.bestTime }}</strong>
                </span>
              </div>
            </div>
          </div>

          <div class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 shadow-sm space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
                {{ $t('lens.collection_heading') }}
              </h2>
              <span class="text-[11px] text-neutral-500 dark:text-neutral-400">
                {{ $t('lens.collection_matched', { shown: collectionSpots.length, total: highlightedProvinces.length }) }}
              </span>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              <button
                v-for="spot in collectionSpots"
                :key="spot.province.slug"
                type="button"
                @click="selectProvince(spot.province.slug)"
                :class="[
                  'group text-left rounded-2xl overflow-hidden border transition',
                  viewScope === 'province' && selectedProvinceSlug === spot.province.slug
                    ? 'border-[#54713d] ring-2 ring-[#54713d]/25 dark:border-[#fbe454] dark:ring-[#fbe454]/25 bg-[#54713d]/5'
                    : 'border-black/[0.07] dark:border-white/10 hover:border-[#54713d]/50',
                ]">
                <div class="aspect-[16/10] overflow-hidden bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center">
                  <img
                    v-if="provincePhotosMap[spot.province.slug]?.[0]?.url"
                    :src="provincePhotosMap[spot.province.slug]?.[0]?.url"
                    :alt="spot.province.name"
                    loading="lazy"
                    class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <span v-else class="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 px-2 text-center">
                    {{ $t('atlas.no_photos') }}
                  </span>
                </div>
                <div class="p-2.5">
                  <div class="text-xs font-extrabold text-neutral-900 dark:text-white truncate">{{ spot.province.name }}</div>
                  <div class="text-[10px] font-semibold text-[#54713d] dark:text-[#fbe454] truncate">
                    {{ provincePhotosMap[spot.province.slug]?.[0]?.landmark || $t('atlas.no_photos') }}
                  </div>
                  <div class="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">{{ localizeRegionName(spot.region.name, locale) }}</div>
                </div>
              </button>
            </div>
          </div>
        </div>
        </div>
      </Transition>
    </div>
  </div>
</template>
