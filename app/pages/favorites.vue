<!--app/pages/favorites.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { localizeCategoryLabel, localizeRegionName, localizeSector } from '~/utils/localeFormat';
import { computeJourneyStats, resolvePinProvince, resolveProvinceFromText } from '~/utils/travelMap';

const { removeFromList, toggleWishlist, wishlist, loadWishlist } = useWishlist();
const { name } = useAppConfig().site;
const localePath = useLocalePath();
const { locale, t } = useI18n();

useHead(() => ({
  title: locale.value === 'en' ? `Travel Map & Saved Pins - ${name}` : `Bản đồ Hành trình Đã Lưu - ${name}`,
  meta: [{ name: 'description', content: t('favorites.page_desc', { name }) }],
}));

onMounted(() => {
  loadWishlist(true);
});

const selectedProvinceSlug = ref<string>('');
const savingSuggestionSlug = ref<string | null>(null);

// Lấy danh sách SMEs thật đã duyệt từ API
const { data: bizData } = await useFetch<any>('/api/businesses');
const allBusinesses = computed<any[]>(() => bizData.value?.businesses || []);

// Lấy danh sách bài đăng thật từ /api/products để nút "Lưu thử 1 chạm" hoạt động với dữ liệu Supabase thật
const { data: feedData } = await useFetch<any>('/api/products', {
  query: { perPage: 120 },
  server: false,
});
const allFeedPosts = computed<any[]>(() => feedData.value?.products?.nodes || feedData.value?.nodes || []);

const journeyStats = computed(() => computeJourneyStats(wishlist.value));

const passportProgressPct = computed(() =>
  Math.min(100, Math.round((journeyStats.value.litProvinceCount / journeyStats.value.totalProvinces) * 100))
);

// Nhóm các ghim đã lưu theo Tỉnh (sắp xếp từ Bắc vào Nam)
const groupedClusters = computed(() => {
  const map = new Map<
    string,
    {
      slug: string;
      provinceName: string;
      regionName: string;
      regionSlug: string;
      coordY: number;
      isMatchedProvince: boolean;
      items: any[];
    }
  >();

  for (const item of wishlist.value) {
    const match = resolvePinProvince(item);
    const key = match ? match.province.slug : '__other__';
    if (!map.has(key)) {
      map.set(key, {
        slug: key,
        provinceName: match ? match.province.name : item.location || (locale.value === 'en' ? 'Vietnam' : 'Khác'),
        regionName: match ? match.region.name : item.region || '',
        regionSlug: match ? match.region.slug : '',
        coordY: match ? match.coord.y : 9999,
        isMatchedProvince: Boolean(match),
        items: [],
      });
    }
    map.get(key)!.items.push(item);
  }

  return Array.from(map.values()).sort((a, b) => a.coordY - b.coordY);
});

const visibleClusters = computed(() => {
  if (!selectedProvinceSlug.value) return groupedClusters.value;
  return groupedClusters.value.filter((c) => c.slug === selectedProvinceSlug.value);
});

const handleMapSelectProvince = (slug: string) => {
  if (!journeyStats.value.countsBySlug[slug]) return;
  selectedProvinceSlug.value = selectedProvinceSlug.value === slug ? '' : slug;
};

const getMatchingSmesForProvince = (provinceSlug: string) => {
  if (!provinceSlug || provinceSlug === '__other__') return [];
  return allBusinesses.value.filter((b) => {
    const match = resolveProvinceFromText(b.province, b.address, b.name);
    return match?.province.slug === provinceSlug;
  });
};

// Gợi ý điểm đến nổi bật khi màn hình trống
const featuredEmptyDestinations = [
  {
    slug: 'ninh-binh',
    name: 'Ninh Bình',
    region: 'Đồng bằng sông Hồng',
    tagline: 'Tràng An, Tam Cốc & Di sản kép UNESCO',
    image: '/images/atlas/ninh-binh-01.jpg',
  },
  {
    slug: 'ha-noi',
    name: 'Hà Nội',
    region: 'Đồng bằng sông Hồng',
    tagline: '36 phố phường, Hồ Gươm & văn hiến nghìn năm',
    image: '/images/atlas/ha-noi-01.jpg',
  },
  {
    slug: 'hue',
    name: 'Huế',
    region: 'Bắc Trung Bộ',
    tagline: 'Đại Nội Cố đô & nhịp sống bên sông Hương',
    image: '/images/atlas/hue-01.jpg',
  },
  {
    slug: 'da-nang',
    name: 'Đà Nẵng',
    region: 'Nam Trung Bộ & Tây Nguyên',
    tagline: 'Bán đảo Sơn Trà, biển xanh & phố cổ Hội An',
    image: '/images/atlas/da-nang-01.jpg',
  },
  {
    slug: 'quang-ninh',
    name: 'Quảng Ninh',
    region: 'Đồng bằng sông Hồng',
    tagline: 'Vịnh Hạ Long kỳ quan thiên nhiên thế giới',
    image: '/images/atlas/quang-ninh-01.jpg',
  },
  {
    slug: 'tp-ho-chi-minh',
    name: 'TP. Hồ Chí Minh',
    region: 'Đông Nam Bộ',
    tagline: 'Di sản kiến trúc Sài Gòn & nhịp sống sáng tạo',
    image: '/images/atlas/tp-ho-chi-minh-01.jpg',
  },
];

const quickSaveProvince = async (dest: (typeof featuredEmptyDestinations)[number]) => {
  savingSuggestionSlug.value = dest.slug;
  try {
    let posts = allFeedPosts.value;
    if (!posts.length) {
      const res: any = await $fetch('/api/products', { query: { perPage: 120 } });
      posts = res?.products?.nodes || res?.nodes || [];
    }

    const found = posts.find((p: any) => {
      const match = resolveProvinceFromText(p.location, p.title, p.name, p.allPaStyle?.nodes?.[0]?.name);
      return match?.province.slug === dest.slug;
    });

    if (!found) {
      push.info(
        locale.value === 'en'
          ? `Explore ${dest.name} on the homepage to pin your favorite photo.`
          : `Hãy khám phá thêm ảnh ${dest.name} ở trang chủ để lưu ghim nhé.`
      );
      await navigateTo(localePath(`/?q=${encodeURIComponent(dest.name)}`));
      return;
    }

    await toggleWishlist(found);
  } finally {
    savingSuggestionSlug.value = null;
  }
};

const clearSelectedIfMissing = () => {
  if (
    selectedProvinceSlug.value &&
    !groupedClusters.value.some((c) => c.slug === selectedProvinceSlug.value)
  ) {
    selectedProvinceSlug.value = '';
  }
};

watch(() => wishlist.value.length, clearSelectedIfMissing);
</script>

<template>
  <div class="max-w-screen-2xl mx-auto px-3 sm:px-5 lg:px-7 py-5 pb-14">
    <!-- ==================== TRẠNG THÁI ĐÃ CÓ GHIM LƯU ==================== -->
    <template v-if="wishlist.length">
      <!-- Thanh tiến độ Hộ chiếu Di sản -->
      <div
        class="mb-5 rounded-3xl bg-white dark:bg-[#171a16] border border-[#181916]/10 dark:border-white/10 p-4 sm:p-5 shadow-sm">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="min-w-0">
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4e6b38]/12 dark:bg-[#fbe454]/15 text-[#2c441e] dark:text-[#fbe454] text-[11px] font-extrabold tracking-wide uppercase mb-2">
              <UIcon name="i-lucide-compass" class="w-3.5 h-3.5" />
              <span>{{ locale === 'en' ? 'Heritage Passport' : 'Hộ chiếu Di sản' }}</span>
            </div>
            <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight text-[#181916] dark:text-white">
              {{ locale === 'en' ? 'My Vietnam Journey Map' : 'Bản đồ Dấu Chân Việt Nam của bạn' }}
            </h1>
            <p class="text-xs sm:text-sm text-[#5e6057] dark:text-[#a3a69c] mt-1">
              {{
                locale === 'en'
                  ? `Lit up ${journeyStats.litProvinceCount} / ${journeyStats.totalProvinces} provinces · ${journeyStats.litRegionCount} / ${journeyStats.totalRegions} regions · ${wishlist.length} saved pins`
                  : `Đã thắp sáng ${journeyStats.litProvinceCount} / ${journeyStats.totalProvinces} tỉnh · ${journeyStats.litRegionCount} / ${journeyStats.totalRegions} vùng miền · ${wishlist.length} điểm đã lưu`
              }}
            </p>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center gap-3 lg:min-w-[340px]">
            <div class="flex-1">
              <div class="flex items-center justify-between text-[11px] font-bold text-[#5e6057] dark:text-[#a3a69c] mb-1.5">
                <span>{{ locale === 'en' ? 'Discovery progress' : 'Tiến độ khám phá' }}</span>
                <span class="text-[#2c441e] dark:text-[#fbe454]">{{ passportProgressPct }}%</span>
              </div>
              <div class="h-2.5 w-full rounded-full bg-[#f0efe8] dark:bg-white/10 overflow-hidden">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#4e6b38] via-[#8fb573] to-[#fbe454] transition-all duration-500 ease-out"
                  :style="{ width: `${Math.max(4, passportProgressPct)}%` }" />
              </div>
            </div>
            <NuxtLink
              :to="localePath('/lens')"
              class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#162412] dark:bg-[#fbe454] text-white dark:text-[#162412] text-xs font-extrabold hover:opacity-95 transition whitespace-nowrap flex-shrink-0">
              <span>{{ locale === 'en' ? 'Open 34-Province Atlas' : 'Mở Atlas 34 tỉnh' }}</span>
              <span aria-hidden="true">→</span>
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Bố cục 2 cột trực quan -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Cột trái: Bản đồ Dấu Chân Việt Nam -->
        <div class="lg:col-span-5 xl:col-span-5 lg:sticky lg:top-20 space-y-3">
          <div class="rounded-3xl overflow-hidden shadow-sm border border-[#2f523d]/40">
            <VietnamMapSvg
              :model-value="selectedProvinceSlug"
              :saved-counts="journeyStats.countsBySlug"
              :show-journey-line="true"
              :hide-ninh-binh-callout="true"
              @update:model-value="handleMapSelectProvince" />
          </div>

          <!-- Chú thích bản đồ -->
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3 py-2 rounded-2xl bg-white dark:bg-[#171a16] border border-[#181916]/8 dark:border-white/10 text-[11px] text-[#5e6057] dark:text-[#a3a69c]">
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-[#8fb573] border border-[#13291d]" />
              {{ locale === 'en' ? 'Saved (1–2)' : 'Đã lưu (1–2)' }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-[#fbe454] border border-[#13291d]" />
              {{ locale === 'en' ? 'Favorite (3+)' : 'Yêu thích (3+)' }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-4 border-t-2 border-dashed border-[#c9a900] dark:border-[#fbe454]" />
              {{ locale === 'en' ? 'Journey route' : 'Tuyến hành trình' }}
            </span>
          </div>

          <!-- Lọc nhanh theo Tỉnh đã lưu -->
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              @click="selectedProvinceSlug = ''"
              :class="[
                'px-3 py-1.5 rounded-full text-xs font-bold transition border',
                !selectedProvinceSlug
                  ? 'bg-[#162412] text-[#fbe454] border-[#162412] dark:bg-[#fbe454] dark:text-[#162412] dark:border-[#fbe454]'
                  : 'bg-white dark:bg-[#171a16] text-[#181916] dark:text-white/80 border-[#181916]/12 dark:border-white/12 hover:border-[#4e6b38]',
              ]">
              {{ locale === 'en' ? `All (${wishlist.length})` : `Tất cả (${wishlist.length})` }}
            </button>
            <button
              v-for="cluster in groupedClusters"
              :key="`chip-${cluster.slug}`"
              type="button"
              @click="selectedProvinceSlug = selectedProvinceSlug === cluster.slug ? '' : cluster.slug"
              :class="[
                'px-3 py-1.5 rounded-full text-xs font-bold transition border inline-flex items-center gap-1',
                selectedProvinceSlug === cluster.slug
                  ? 'bg-[#162412] text-[#fbe454] border-[#162412] dark:bg-[#fbe454] dark:text-[#162412] dark:border-[#fbe454]'
                  : 'bg-white dark:bg-[#171a16] text-[#181916] dark:text-white/80 border-[#181916]/12 dark:border-white/12 hover:border-[#4e6b38]',
              ]">
              <span>{{ cluster.provinceName }}</span>
              <span class="opacity-70">· {{ cluster.items.length }}</span>
            </button>
          </div>
        </div>

        <!-- Cột phải: Tự động gom cụm theo Tỉnh / Vùng + Gợi ý SMEs -->
        <div class="lg:col-span-7 xl:col-span-7 space-y-6">
          <div
            v-if="selectedProvinceSlug"
            class="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#fbe454]/20 dark:bg-[#fbe454]/10 border border-[#d6b61e]/40 text-xs sm:text-sm">
            <span class="font-bold text-[#181916] dark:text-white">
              {{
                locale === 'en'
                  ? `Filtering: ${visibleClusters[0]?.provinceName || ''}`
                  : `Đang lọc theo: ${visibleClusters[0]?.provinceName || ''}`
              }}
            </span>
            <button
              type="button"
              @click="selectedProvinceSlug = ''"
              class="font-extrabold text-[#2c441e] dark:text-[#fbe454] hover:underline whitespace-nowrap">
              {{ locale === 'en' ? 'Show all provinces' : 'Xem tất cả các tỉnh' }}
            </button>
          </div>

          <section
            v-for="cluster in visibleClusters"
            :key="`cluster-${cluster.slug}`"
            class="rounded-3xl bg-white dark:bg-[#171a16] border border-[#181916]/8 dark:border-white/10 p-4 sm:p-5 shadow-sm">
            <!-- Header cụm tỉnh -->
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#181916]/8 dark:border-white/10">
              <div class="min-w-0">
                <div v-if="cluster.regionName" class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#4e6b38] dark:text-[#a8cb8c]">
                  {{ localizeRegionName(cluster.regionName, locale) }}
                </div>
                <div class="flex items-center gap-2 mt-0.5">
                  <h2 class="text-lg sm:text-xl font-extrabold text-[#181916] dark:text-white">
                    {{ cluster.provinceName }}
                  </h2>
                  <span class="px-2 py-0.5 rounded-full bg-[#f3f2ec] dark:bg-white/10 text-[11px] font-bold text-[#5e6057] dark:text-white/80">
                    {{ cluster.items.length }} {{ locale === 'en' ? 'pins' : 'điểm' }}
                  </span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <NuxtLink
                  v-if="cluster.slug === 'ninh-binh'"
                  :to="localePath('/lens?view=ninh-binh-3d')"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#162412] text-[#fbe454] text-[11px] font-extrabold hover:opacity-90 transition">
                  <UIcon name="i-lucide-box" class="w-3.5 h-3.5" />
                  <span>{{ locale === 'en' ? 'Ninh Binh 3D →' : 'Ninh Bình 3D →' }}</span>
                </NuxtLink>
                <NuxtLink
                  v-if="cluster.isMatchedProvince"
                  :to="localePath(`/provinces/${cluster.slug}`)"
                  class="text-xs font-bold text-[#4e6b38] dark:text-[#fbe454] hover:underline whitespace-nowrap">
                  {{ locale === 'en' ? 'Explore →' : 'Khám phá tỉnh →' }}
                </NuxtLink>
              </div>
            </div>

            <!-- Lưới ảnh ghim đã lưu trong tỉnh -->
            <TransitionGroup
              name="shrink"
              tag="div"
              class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              <div
                v-for="product in cluster.items"
                :key="product.databaseId"
                class="relative group select-none">
                <div class="relative overflow-hidden pb-[122%] rounded-2xl bg-neutral-200 dark:bg-neutral-800">
                  <NuxtImg
                    :alt="product.name"
                    class="absolute inset-0 w-full h-full object-cover vl-photo-zoom"
                    :src="product.image?.sourceUrl"
                    loading="lazy" />
                  <NuxtLink
                    class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent hover:from-black/85 flex items-end p-4 transition"
                    :to="localePath(`/product/${product.slug}-${(product.sku || `VL${product.databaseId}`).split('-')[0]}`)">
                    <div class="grid gap-1 text-white min-w-0">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-[#fbe454]">
                        {{ localizeCategoryLabel(product.category || product.categoryLabel, locale) }}
                      </span>
                      <div class="text-sm font-bold leading-snug line-clamp-2">{{ product.name }}</div>
                      <div class="text-[11px] text-white/75 truncate">{{ product.author || product.location }}</div>
                    </div>
                  </NuxtLink>
                </div>
                <button
                  type="button"
                  class="absolute top-2.5 right-2.5 z-10 w-9 h-9 rounded-full flex justify-center items-center bg-[#4e6b38]/92 hover:bg-red-600 text-white shadow-md transition"
                  :title="$t('favorites.unsave_title')"
                  @click="removeFromList(product.databaseId)">
                  <UIcon name="i-iconamoon-heart-fill" class="w-4 h-4" />
                </button>
              </div>
            </TransitionGroup>

            <!-- Gợi ý Đối tác SMEs bản địa (B2B) -->
            <div
              v-if="getMatchingSmesForProvince(cluster.slug).length || cluster.slug === 'ninh-binh'"
              class="mt-5 pt-4 border-t border-dashed border-[#181916]/12 dark:border-white/12">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div class="flex items-center gap-2">
                  <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#4e6b38]/12 dark:bg-[#fbe454]/15 text-[#2c441e] dark:text-[#fbe454]">
                    <UIcon name="i-lucide-building-2" class="w-3.5 h-3.5" />
                  </span>
                  <h3 class="text-xs sm:text-sm font-extrabold text-[#181916] dark:text-white">
                    {{
                      locale === 'en'
                        ? `Local Partners in ${cluster.provinceName}`
                        : `Đối tác địa phương tại ${cluster.provinceName}`
                    }}
                  </h3>
                </div>
                <NuxtLink
                  v-if="cluster.slug === 'ninh-binh'"
                  :to="localePath('/lens?view=ninh-binh-3d')"
                  class="text-[11px] font-bold text-[#4e6b38] dark:text-[#fbe454] hover:underline">
                  {{ locale === 'en' ? 'View partners on 3D map →' : 'Xem vị trí trên bản đồ 3D →' }}
                </NuxtLink>
              </div>

              <div
                v-if="getMatchingSmesForProvince(cluster.slug).length"
                class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <NuxtLink
                  v-for="biz in getMatchingSmesForProvince(cluster.slug)"
                  :key="`biz-${biz.id}`"
                  :to="localePath(`/business/${biz.slug}`)"
                  class="flex items-center gap-3 p-2.5 rounded-2xl bg-[#f7f6f0] dark:bg-white/[0.04] hover:bg-[#efede3] dark:hover:bg-white/[0.08] border border-[#181916]/6 dark:border-white/8 transition group">
                  <img
                    v-if="biz.logo_url || biz.cover_url"
                    :src="biz.logo_url || biz.cover_url"
                    :alt="biz.name"
                    class="w-11 h-11 rounded-xl object-cover flex-shrink-0 border border-black/5 dark:border-white/10" />
                  <div
                    v-else
                    class="w-11 h-11 rounded-xl bg-[#243d2b] text-[#fbe454] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                    {{ (biz.name || 'VL').slice(0, 2).toUpperCase() }}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-bold text-[#181916] dark:text-white truncate group-hover:text-[#4e6b38] dark:group-hover:text-[#fbe454] transition">
                      {{ biz.name }}
                    </div>
                    <div class="text-[11px] text-[#5e6057] dark:text-[#a3a69c] truncate">
                      {{ localizeSector(biz.sector || 'Du lịch bản địa', locale) }}
                    </div>
                  </div>
                  <UIcon name="i-lucide-chevron-right" class="w-4 h-4 text-[#5e6057] dark:text-white/40 flex-shrink-0" />
                </NuxtLink>
              </div>
            </div>
          </section>
        </div>
      </div>
    </template>

    <!-- ==================== MÀN HÌNH TRỐNG SANG TRỌNG ==================== -->
    <div
      v-else
      class="rounded-3xl bg-white dark:bg-[#171a16] border border-[#181916]/10 dark:border-white/10 p-4 sm:p-6 lg:p-8 shadow-sm">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <!-- Bên trái: Bản đồ Việt Nam mờ sang trọng -->
        <div class="lg:col-span-5">
          <div class="relative rounded-3xl overflow-hidden border border-[#2f523d]/40">
            <VietnamMapSvg
              model-value=""
              :dimmed="true"
              :hide-ninh-binh-callout="true" />
            <div class="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 border border-[#fbe454]/40 text-[#fbe454] text-[11px] font-extrabold backdrop-blur-md">
              <UIcon name="i-lucide-sparkles" class="w-3.5 h-3.5" />
              <span>{{ locale === 'en' ? '0 / 34 provinces · 0 / 6 regions' : '0 / 34 tỉnh · 0 / 6 vùng miền' }}</span>
            </div>
          </div>
        </div>

        <!-- Bên phải: Lời mời + 6 gợi ý điểm đến lưu thử 1 chạm -->
        <div class="lg:col-span-7">
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4e6b38]/12 dark:bg-[#fbe454]/15 text-[#2c441e] dark:text-[#fbe454] text-[11px] font-extrabold uppercase tracking-wider mb-3">
            <UIcon name="i-lucide-map-pin" class="w-3.5 h-3.5" />
            <span>{{ locale === 'en' ? 'Heritage Passport' : 'Hộ chiếu Di sản Việt Nam' }}</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#181916] dark:text-white leading-tight">
            {{
              locale === 'en'
                ? 'Save your first pin to light up your Vietnam travel map'
                : 'Lưu ghim đầu tiên để thắp sáng bản đồ hành trình Việt Nam của bạn'
            }}
          </h1>
          <p class="text-sm text-[#5e6057] dark:text-[#a3a69c] mt-2.5 max-w-2xl">
            {{
              locale === 'en'
                ? 'Every saved place lights up its province, builds your North–South route, and unlocks curated local partners.'
                : 'Mỗi địa điểm bạn lưu sẽ thắp sáng một tỉnh thành, tự động vẽ tuyến hành trình xuyên Việt và gợi ý đối tác địa phương uy tín.'
            }}
          </p>

          <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div
              v-for="dest in featuredEmptyDestinations"
              :key="dest.slug"
              class="rounded-2xl overflow-hidden bg-[#f7f6f0] dark:bg-white/[0.04] border border-[#181916]/8 dark:border-white/10 flex flex-col">
              <div class="relative h-28 overflow-hidden">
                <img
                  :src="dest.image"
                  :alt="dest.name"
                  class="w-full h-full object-cover"
                  loading="lazy" />
                <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-2.5">
                  <div class="text-white">
                    <div class="text-xs font-extrabold leading-tight">{{ dest.name }}</div>
                    <div class="text-[10px] text-white/80 truncate">{{ localizeRegionName(dest.region, locale) }}</div>
                  </div>
                </div>
              </div>
              <div class="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <p class="text-[11px] text-[#5e6057] dark:text-[#a3a69c] line-clamp-2">{{ dest.tagline }}</p>
                <button
                  type="button"
                  :disabled="savingSuggestionSlug === dest.slug"
                  @click="quickSaveProvince(dest)"
                  class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4e6b38] hover:bg-[#3f582c] text-white text-[11px] font-bold transition disabled:opacity-60">
                  <UIcon
                    :name="savingSuggestionSlug === dest.slug ? 'i-lucide-loader-2' : 'i-lucide-heart'"
                    :class="['w-3.5 h-3.5', savingSuggestionSlug === dest.slug ? 'animate-spin' : '']" />
                  <span>{{ locale === 'en' ? 'Quick save' : 'Lưu thử 1 chạm' }}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <NuxtLink
              :to="localePath('/')"
              class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#162412] dark:bg-[#fbe454] text-white dark:text-[#162412] text-xs font-extrabold hover:opacity-95 transition">
              <span>{{ locale === 'en' ? 'Explore FOR YOU feed' : 'Khám phá trang chủ FOR YOU' }}</span>
              <span aria-hidden="true">→</span>
            </NuxtLink>
            <NuxtLink
              :to="localePath('/lens?view=ninh-binh-3d')"
              class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#181916]/15 dark:border-white/15 text-[#181916] dark:text-white text-xs font-bold hover:bg-black/5 dark:hover:bg-white/5 transition">
              <UIcon name="i-lucide-box" class="w-3.5 h-3.5 text-[#4e6b38] dark:text-[#fbe454]" />
              <span>{{ locale === 'en' ? 'Try Ninh Binh 3D' : 'Trải nghiệm Ninh Bình 3D' }}</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="postcss">
.shrink-move,
.shrink-enter-active,
.shrink-leave-active {
  transition: all 0.45s cubic-bezier(0.55, 0, 0.1, 1);
}
.shrink-enter-from,
.shrink-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(18%);
}
.shrink-leave-active {
  position: absolute;
}
</style>
