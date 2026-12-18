<!--app/pages/provinces/[slug].vue-->
<script setup lang="ts">
import { getAtlasProvinceBySlug, getCuratedAtlasPhotos, type AtlasPhotoItem } from '~/data/atlasCatalog';
import { localizeRegionName, localizeSector } from '~/utils/localeFormat';

const route = useRoute();
const localePath = useLocalePath();
const { locale, t } = useI18n();

const found = computed(() => getAtlasProvinceBySlug(route.params.slug.toString()));

// Hệ ảnh riêng biệt cho từng tỉnh thành (độc lập với FOR YOU)
const provincePhotos = computed<AtlasPhotoItem[]>(() => {
  if (!found.value) return [];
  return getCuratedAtlasPhotos(found.value.province.slug, 5);
});

const festivalHighlightPhoto = computed(() => provincePhotos.value[1]?.url || provincePhotos.value[0]?.url || null);

useHead(() => ({
  title: found.value ? `${found.value.province.name} — ${t('province_detail.page_title_suffix')}` : 'VINALENS',
}));

const activeLightbox = ref<AtlasPhotoItem | null>(null);
const visitedSlugs = ref<string[]>([]);

onMounted(() => {
  try {
    const raw = localStorage.getItem('vinalens-travel-passport');
    if (raw) visitedSlugs.value = JSON.parse(raw);
  } catch {}
});

const isStamped = computed(() => Boolean(found.value && visitedSlugs.value.includes(found.value.province.slug)));

const toggleStamp = () => {
  if (!found.value) return;
  const slug = found.value.province.slug;
  if (visitedSlugs.value.includes(slug)) {
    visitedSlugs.value = visitedSlugs.value.filter((s) => s !== slug);
  } else {
    visitedSlugs.value = [...visitedSlugs.value, slug];
  }
  try {
    localStorage.setItem('vinalens-travel-passport', JSON.stringify(visitedSlugs.value));
  } catch {}
};

const { data: bizData } = await useFetch<any>('/api/businesses', {
  query: computed(() => ({ province: found.value?.province.name || '' })),
});
const localBrands = computed<any[]>(() => bizData.value?.businesses || []);

const navSections = computed(() => [
  { id: 'sec-01', num: '01', label: t('province_detail.sec1_nav') },
  { id: 'sec-02', num: '02', label: t('province_detail.sec2_nav') },
  { id: 'sec-03', num: '03', label: t('province_detail.sec3_nav') },
  { id: 'sec-04', num: '04', label: t('province_detail.sec4_nav') },
  { id: 'sec-05', num: '05', label: t('province_detail.sec5_nav') },
  { id: 'sec-06', num: '06', label: t('province_detail.sec6_nav') },
  { id: 'sec-07', num: '07', label: t('province_detail.sec7_nav') },
]);
</script>

<template>
  <div v-if="!found" class="max-w-3xl mx-auto p-8 text-center">
    <h1 class="text-2xl font-bold mb-3">{{ $t('province_detail.not_found') }}</h1>
    <NuxtLink :to="localePath('/lens')" class="text-[#54713d] dark:text-[#8fb573] font-semibold hover:underline">
      {{ $t('province_detail.back_to_map') }}
    </NuxtLink>
  </div>

  <div v-else class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] pb-16">
    <div class="sticky top-14 sm:top-[68px] z-20 bg-white/90 dark:bg-[#141414]/90 backdrop-blur-md border-b border-black/[0.06] dark:border-white/[0.08]">
      <div class="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <a
            v-for="s in navSections"
            :key="s.id"
            :href="`#${s.id}`"
            class="px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap bg-[#f3f2ed] dark:bg-neutral-800 hover:bg-[#54713d] hover:text-white transition">
            <span class="text-[#54713d] dark:text-[#fbe454] mr-1">{{ s.num }}/7</span>{{ s.label }}
          </a>
        </div>
        <NuxtLink
          :to="localePath('/lens')"
          class="hidden sm:inline-flex text-xs font-bold text-[#54713d] dark:text-[#fbe454] whitespace-nowrap hover:underline">
          {{ $t('province_detail.map_short') }}
        </NuxtLink>
      </div>
    </div>

    <div class="max-w-6xl mx-auto px-3 sm:px-6 pt-5 space-y-8">
      <section id="sec-01" class="relative rounded-[28px] sm:rounded-[34px] overflow-hidden shadow-xl bg-[#192c1e] text-white min-h-[320px] sm:min-h-[420px]">
        <img
          v-if="provincePhotos[0]?.url"
          :src="provincePhotos[0].url"
          :alt="found.province.name"
          class="w-full h-[320px] sm:h-[420px] object-cover opacity-80" />
        <div class="absolute inset-0 bg-gradient-to-t from-[#122015] via-[#122015]/55 to-transparent p-6 sm:p-10 flex flex-col justify-between">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-black">{{ $t('province_detail.sec1_badge') }}</span>
              <span class="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold">{{ localizeRegionName(found.region.name, locale) }}</span>
              <span class="px-3 py-1 rounded-full bg-black/45 text-white/85 text-xs font-medium">{{ found.meta.geoCoords }}</span>
            </div>

            <button
              type="button"
              @click="toggleStamp"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition active:scale-95 border',
                isStamped
                  ? 'bg-[#fbe454] text-[#1c2b12] border-[#fbe454]'
                  : 'bg-black/45 text-white border-white/25 hover:bg-white/20',
              ]">
              {{ isStamped ? $t('province_detail.stamp_done', { count: visitedSlugs.length }) : $t('province_detail.stamp_add', { count: visitedSlugs.length }) }}
            </button>
          </div>

          <div class="space-y-2 max-w-3xl">
            <div class="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#fbe454]">
              {{ found.meta.identitySlogan }}
            </div>
            <h1 class="text-3xl sm:text-5xl font-black tracking-tight">{{ found.province.name }}</h1>
            <p class="text-sm sm:text-base text-white/90 leading-relaxed">
              {{ found.province.tagline }} {{ found.province.about }}
            </p>
          </div>
        </div>
      </section>

      <!-- 02 / 7 · LANDMARKS & FOR YOU PHOTOS (tối đa 5 ảnh/tỉnh) -->
      <section id="sec-02" class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span class="text-xs font-black uppercase tracking-widest text-[#54713d] dark:text-[#fbe454]">{{ $t('province_detail.sec2_badge') }}</span>
            <h2 class="text-2xl font-extrabold text-neutral-900 dark:text-white mt-0.5">
              {{ $t('atlas.landmarks_heading', { province: found.province.name }) }}
            </h2>
          </div>
          <span class="text-[11px] font-semibold text-neutral-500">{{ $t('atlas.from_for_you') }}</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            v-for="h in found.province.highlights"
            :key="h.name"
            class="rounded-2xl p-4 bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.05] dark:border-white/10">
            <div class="font-bold text-sm text-[#54713d] dark:text-[#fbe454]">{{ h.name }}</div>
            <p class="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed">{{ h.desc }}</p>
          </div>
        </div>

        <div v-if="provincePhotos.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            v-for="(item, idx) in provincePhotos"
            :key="item.url + idx"
            type="button"
            @click="activeLightbox = item"
            class="group text-left overflow-hidden rounded-2xl border border-black/[0.07] dark:border-white/10 bg-[#f7f6f1] dark:bg-neutral-800/70 hover:border-[#54713d] transition flex flex-col">
            <div class="aspect-[16/10] w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800 relative">
              <img :src="item.url" :alt="item.landmark" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              <span class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-[#fbe454] text-[10px] font-bold">
                #{{ idx + 1 }}
              </span>
            </div>
            <div class="p-3 space-y-1 flex-1">
              <div class="text-xs sm:text-sm font-extrabold text-neutral-900 dark:text-white leading-snug">
                {{ item.landmark }}
              </div>
              <p class="text-[11px] text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                {{ item.note }}
              </p>
            </div>
          </button>
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-[#54713d]/35 bg-[#f7f6f1] dark:bg-neutral-800/50 p-6 text-center space-y-1">
          <div class="text-sm font-extrabold text-neutral-900 dark:text-white">{{ $t('atlas.no_photos') }}</div>
          <p class="text-xs text-neutral-500 dark:text-neutral-400">{{ $t('atlas.no_photos_hint') }}</p>
        </div>
      </section>

      <!-- 03 / 7 · LIVING CULTURE & REGIONAL FESTIVALS -->
      <section id="sec-03" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div class="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-4 shadow-sm">
          <div class="space-y-2.5">
            <span class="text-xs font-black uppercase tracking-widest text-[#54713d] dark:text-[#fbe454]">{{ $t('province_detail.sec3_badge') }}</span>
            <h2 class="text-2xl font-extrabold text-neutral-900 dark:text-white">{{ $t('province_detail.sec3_title') }}</h2>
            <p class="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{{ found.meta.livingCulture }}</p>
          </div>
          <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 p-4 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">
            <strong class="text-[#54713d] dark:text-[#fbe454]">{{ $t('province_detail.meaning_label') }}</strong> {{ found.meta.culturalMeaning }}
          </div>
        </div>

        <div class="lg:col-span-5 rounded-[28px] overflow-hidden relative min-h-[240px] bg-[#233318] text-white shadow-sm">
          <img v-if="festivalHighlightPhoto" :src="festivalHighlightPhoto" :alt="found.region.name" class="w-full h-full object-cover opacity-80" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-6 flex flex-col justify-end">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">{{ $t('province_detail.regional_festival') }}</span>
            <h3 class="text-lg font-extrabold mt-0.5">{{ localizeRegionName(found.region.name, locale) }}</h3>
            <p class="text-xs text-white/85 mt-1">{{ found.region.heritagePoints[0] }}</p>
          </div>
        </div>
      </section>

      <!-- 04 / 7 · HERITAGE, CRAFT & TIMELINE (Học từ Ấn Triện Di Sản) -->
      <section id="sec-04" class="rounded-[28px] bg-gradient-to-br from-[#233318] to-[#3f572c] text-white p-6 sm:p-8 lg:p-10 shadow-lg space-y-6">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <span class="text-xs font-black uppercase tracking-widest text-[#fbe454]">{{ $t('province_detail.sec4_badge') }}</span>
            <h2 class="text-2xl sm:text-3xl font-extrabold mt-1">{{ $t('province_detail.sec4_title') }}</h2>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-6 rounded-2xl bg-white/10 border border-white/15 p-5 space-y-2">
            <div class="text-sm font-extrabold text-[#fbe454]">{{ $t('province_detail.craft_highlight') }}</div>
            <p class="text-sm text-white/90 leading-relaxed">{{ found.meta.heritageCraft }}</p>
          </div>

          <div class="lg:col-span-6 space-y-3">
            <div
              v-for="(m, i) in found.meta.timeline"
              :key="i"
              class="flex items-start gap-3.5 rounded-2xl bg-black/25 border border-white/10 p-4">
              <span class="px-2.5 py-1 rounded-lg bg-[#fbe454] text-[#1c2b12] text-xs font-black flex-shrink-0">
                {{ m.year }}
              </span>
              <p class="text-xs sm:text-sm text-white/90 leading-relaxed">{{ m.event }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 05 / 7 · LOCAL TASTE & 06 / 7 · EXPERIENCES BY LOCAL SMEs -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div id="sec-05" class="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-3 shadow-sm">
          <span class="text-xs font-black uppercase tracking-widest text-[#54713d] dark:text-[#fbe454]">{{ $t('province_detail.sec5_badge') }}</span>
          <h2 class="text-2xl font-extrabold text-neutral-900 dark:text-white">{{ $t('province_detail.sec5_title') }}</h2>
          <p class="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{{ found.meta.localTaste }}</p>
        </div>

        <div id="sec-06" class="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-4 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-xs font-black uppercase tracking-widest text-[#54713d] dark:text-[#fbe454]">{{ $t('province_detail.sec6_badge') }}</span>
              <h2 class="text-2xl font-extrabold text-neutral-900 dark:text-white mt-0.5">
                {{ $t('province_detail.sec6_title', { province: found.province.name }) }}
              </h2>
            </div>
            <NuxtLink :to="localePath('/business')" class="text-xs font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
              {{ $t('business.directory_title') }} →
            </NuxtLink>
          </div>

          <div v-if="localBrands.length" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NuxtLink
              v-for="b in localBrands"
              :key="b.slug"
              :to="localePath(`/business/${b.slug}`)"
              class="group rounded-2xl overflow-hidden border border-black/[0.08] dark:border-white/10 hover:border-[#54713d] transition flex flex-col">
              <div class="aspect-[16/9] overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                <img v-if="b.cover_url || b.logo_url" :src="b.cover_url || b.logo_url" :alt="b.name" class="w-full h-full object-cover group-hover:scale-105 transition" />
              </div>
              <div class="p-4 space-y-1">
                <div class="text-[11px] font-bold text-[#54713d] dark:text-[#fbe454]">{{ localizeSector(b.sector, locale) }}</div>
                <div class="font-extrabold text-sm text-neutral-900 dark:text-white">{{ b.name }}</div>
                <p class="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">{{ b.address || b.province }}</p>
              </div>
            </NuxtLink>
          </div>

          <div v-else class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-dashed border-[#54713d]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="text-sm font-extrabold text-neutral-900 dark:text-white">
                {{ $t('business.empty_title') }}
              </div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400">
                {{ $t('business.empty_desc') }}
              </p>
            </div>
            <NuxtLink
              :to="localePath('/business/onboarding')"
              class="self-start sm:self-auto px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold whitespace-nowrap transition flex-shrink-0">
              + {{ $t('business.create_profile_cta') }} →
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- 07 / 7 · TRAVEL GUIDE -->
      <section id="sec-07" class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-4 shadow-sm">
        <div>
          <span class="text-xs font-black uppercase tracking-widest text-[#54713d] dark:text-[#fbe454]">{{ $t('province_detail.sec7_badge') }}</span>
          <h2 class="text-2xl font-extrabold text-neutral-900 dark:text-white mt-0.5">{{ $t('province_detail.sec7_title') }}</h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 p-4">
            <div class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">{{ $t('province_detail.ideal_time') }}</div>
            <div class="text-sm font-semibold text-neutral-900 dark:text-white">{{ found.province.bestTime }}</div>
          </div>
          <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 p-4">
            <div class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">{{ $t('province_detail.climate') }}</div>
            <div class="text-sm font-semibold text-neutral-900 dark:text-white">{{ found.province.climate }}</div>
          </div>
          <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 p-4">
            <div class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">{{ $t('province_detail.transport') }}</div>
            <div class="text-sm font-semibold text-neutral-900 dark:text-white">{{ found.province.transport }}</div>
          </div>
        </div>
      </section>
    </div>

    <!-- Lightbox ảnh phóng to kèm ghi chú danh thắng -->
    <div
      v-if="activeLightbox"
      @click="activeLightbox = null"
      class="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3 cursor-zoom-out">
      <img :src="activeLightbox.url" :alt="activeLightbox.landmark" class="max-w-full max-h-[78vh] rounded-2xl shadow-2xl object-contain" />
      <div class="max-w-2xl text-center text-white space-y-1">
        <div class="text-sm sm:text-base font-extrabold text-[#fbe454]">{{ activeLightbox.landmark }}</div>
        <p class="text-xs sm:text-sm text-white/85">{{ activeLightbox.note }}</p>
      </div>
    </div>
  </div>
</template>
