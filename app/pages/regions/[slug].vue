<!--app/pages/regions/[slug].vue-->
<script setup lang="ts">
import { findRegionBySlug } from '~/data/vietnamRegions';
import { useAccountRole } from '~/composables/useAccountRole';
import { localizeRegionName, localizeRegionHeritageTitle, localizeRegionDesc, localizeRegionHeritagePoints } from '~/utils/localeFormat';

const route = useRoute();
const localePath = useLocalePath();
const { locale } = useI18n();
const { canPublish } = useAccountRole();

const region = computed(() => findRegionBySlug(route.params.slug.toString()));
const regionPosts = ref<any[]>([]);

useHead(() => ({
  title: region.value ? localizeRegionName(region.value.name, locale.value) : 'VINALENS',
}));

onMounted(async () => {
  if (!region.value) return;
  const res: any = await $fetch('/api/products', { query: { category: region.value.name } });
  regionPosts.value = res.products.nodes || [];
});
</script>

<template>
  <div v-if="!region" class="max-w-3xl mx-auto p-8 text-center">
    <h1 class="text-2xl font-bold mb-3">{{ $t('region_detail.not_found') }}</h1>
    <NuxtLink :to="localePath('/lens')" class="text-[#54713d] dark:text-[#8fb573] font-semibold hover:underline">{{ $t('region_detail.back_to_map') }}</NuxtLink>
  </div>

  <div v-else class="max-w-screen-xl mx-auto px-4 lg:px-8 py-4 space-y-8">
    <nav class="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
      <NuxtLink :to="localePath('/')" class="hover:text-neutral-900 dark:hover:text-white">{{ $t('nav.home') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/lens')" class="hover:text-neutral-900 dark:hover:text-white">{{ $t('region_detail.destinations') }}</NuxtLink>
      <span>/</span>
      <span class="text-neutral-900 dark:text-white font-semibold">{{ localizeRegionName(region.name, locale) }}</span>
    </nav>

    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl lg:text-4xl font-black tracking-tight text-neutral-900 dark:text-white">{{ localizeRegionName(region.name, locale) }}</h1>
        <p class="text-sm lg:text-base text-neutral-600 dark:text-neutral-300 mt-2 max-w-2xl">{{ localizeRegionDesc(region.slug, region.desc, locale) }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <NuxtLink
          :to="localePath('/lens')"
          class="px-4 py-2 rounded-full text-xs font-bold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
          {{ $t('home.map_6_regions') }}
        </NuxtLink>
        <NuxtLink
          v-if="canPublish"
          :to="localePath(`/create?region=${encodeURIComponent(region.name)}`)"
          class="px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-[#54713d] hover:bg-[#435c30] text-white transition-colors active:scale-95">
          {{ $t('region_detail.publish_in_region') }}
        </NuxtLink>
        <NuxtLink
          v-else
          :to="localePath('/b2b')"
          class="px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-[#54713d] hover:bg-[#435c30] text-white transition-colors active:scale-95">
          {{ $t('region_detail.b2b_in_region') }}
        </NuxtLink>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch vl-hero-enter">
      <div class="lg:col-span-7 rounded-[28px] overflow-hidden bg-neutral-100 dark:bg-neutral-900 min-h-[260px]">
        <img :src="region.heroImage" :alt="localizeRegionName(region.name, locale)" class="w-full h-full object-cover" />
      </div>
      <div class="lg:col-span-5 rounded-[28px] bg-[#f8f5f0] dark:bg-neutral-900 border border-neutral-200/70 dark:border-neutral-800 p-6 flex flex-col justify-center">
        <h2 class="text-xl font-bold text-neutral-900 dark:text-white mb-3">{{ localizeRegionHeritageTitle(region.slug, region.heritageTitle, locale) }}</h2>
        <ul class="space-y-2.5 text-sm text-neutral-600 dark:text-neutral-300">
          <li v-for="(pt, idx) in localizeRegionHeritagePoints(region.slug, region.heritagePoints, locale)" :key="idx" class="flex items-start gap-2.5">
            <span class="w-2 h-2 rounded-full bg-[#54713d] mt-2 flex-shrink-0"></span>
            <span>{{ pt }}</span>
          </li>
        </ul>
      </div>
    </div>

    <section>
      <h2 class="text-2xl font-bold text-neutral-900 dark:text-white mb-4">{{ $t('region_detail.explore_provinces') }}</h2>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <NuxtLink
          v-for="prov in region.provinces"
          :key="prov.slug"
          :to="localePath(`/provinces/${prov.slug}`)"
          class="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-neutral-900 shadow-sm">
          <img :src="prov.image" :alt="prov.name" class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20 flex items-center justify-center p-4">
            <span class="text-white text-xl lg:text-2xl font-bold text-center drop-shadow">{{ prov.name }}</span>
          </div>
          <span class="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/25 backdrop-blur-sm text-white flex items-center justify-center text-xs group-hover:bg-white group-hover:text-black transition">
            →
          </span>
        </NuxtLink>
      </div>
    </section>

    <section v-if="regionPosts.length">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-bold text-neutral-900 dark:text-white">{{ $t('region_detail.pins_in_region', { region: localizeRegionName(region.name, locale) }) }}</h2>
        <NuxtLink :to="localePath(`/?category=${encodeURIComponent(region.name)}`)" class="text-xs font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
          {{ $t('region_detail.filter_on_home') }}
        </NuxtLink>
      </div>
      <div class="columns-2 md:columns-3 lg:columns-4 gap-4">
        <ProductCard :products="regionPosts" />
      </div>
    </section>
  </div>
</template>
