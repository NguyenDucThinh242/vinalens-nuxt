<!--app/pages/business/index.vue-->
<script setup lang="ts">
import { useAccountRole } from '~/composables/useAccountRole';
import { localizeSector } from '~/utils/localeFormat';

const { locale, t } = useI18n();
const localePath = useLocalePath();
const { canPublish } = useAccountRole();

useHead(() => ({
  title: `${t('business.directory_title')} - VINALENS`,
}));

const sectors = ['Tất cả', 'Resort & Lưu trú', 'Làng nghề & Thủ công', 'Tour & Trải nghiệm', 'Văn hoá & Đặc sản'] as const;
const selectedSector = ref<string>('Tất cả');

const { data: listData } = await useFetch<any>('/api/businesses');
const { data: myData } = await useFetch<any>('/api/businesses', {
  query: { mine: '1' },
});

const allBusinesses = computed<any[]>(() => listData.value?.businesses || []);
const myBusinesses = computed<any[]>(() => myData.value?.businesses || []);

const filteredBusinesses = computed(() => {
  if (selectedSector.value === 'Tất cả') return allBusinesses.value;
  return allBusinesses.value.filter((b) => b.sector === selectedSector.value);
});
</script>

<template>
  <div class="min-h-screen bg-[#fbfaf7] dark:bg-[#10120f] px-3 sm:px-5 lg:px-8 pt-4 pb-16">
    <div class="max-w-7xl mx-auto space-y-8">
      <!-- Hero Không gian Doanh nghiệp kiểu Agency Editorial (0px sharp, đường kẻ 1px, CTA ↗) -->
      <section class="vl-hero-enter bg-[#0f140d] text-white p-6 sm:p-10 lg:p-12 border-l-2 border-[#fbe454]">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div class="space-y-3 max-w-2xl">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold uppercase tracking-widest text-[#fbe454]">
                {{ $t('business.directory_badge') }}
              </span>
              <span class="h-[1px] w-14 bg-[#fbe454]/60" />
            </div>
            <h1 class="text-2xl sm:text-4xl font-bold uppercase tracking-tight leading-tight">
              {{ $t('business.directory_title') }}
            </h1>
            <p class="text-sm sm:text-base text-[#cfcfcf] leading-relaxed">
              {{ $t('business.directory_desc') }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-6 flex-shrink-0">
            <NuxtLink
              v-if="canPublish"
              :to="localePath('/business/onboarding')"
              class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#fbe454] hover:text-white transition-colors">
              + {{ $t('business.create_profile_cta') }} ↗
            </NuxtLink>
            <NuxtLink
              v-else
              :to="localePath('/b2b')"
              class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#fbe454] hover:text-white transition-colors">
              {{ $t('business.learn_b2b_cta') }} ↗
            </NuxtLink>
            <NuxtLink
              :to="localePath('/lens')"
              class="text-xs sm:text-sm font-semibold text-white/80 hover:text-white border-b border-white/40 pb-0.5 transition-colors">
              {{ $t('nav.lens') }}
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- Hồ sơ của tôi (nếu chủ doanh nghiệp đang đăng nhập và có hồ sơ) -->
      <section v-if="canPublish && myBusinesses.length" class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-extrabold text-neutral-900 dark:text-white">{{ $t('business.my_profiles') }}</h2>
          <NuxtLink :to="localePath('/business/onboarding')" class="text-xs font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
            + {{ $t('business.create_profile_cta') }}
          </NuxtLink>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="mb in myBusinesses"
            :key="mb.id"
            class="rounded-2xl bg-white dark:bg-[#181818] border border-[#54713d]/35 dark:border-[#fbe454]/25 p-4 flex items-center gap-4 shadow-xs">
            <img
              v-if="mb.cover_url || mb.logo_url"
              :src="mb.cover_url || mb.logo_url"
              :alt="mb.name"
              class="w-20 h-20 rounded-xl object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-800" />
            <div class="flex-1 min-w-0 space-y-2">
              <div>
                <div class="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    :class="[
                      'inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase',
                      mb.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                    ]">
                    {{ mb.status === 'approved' ? $t('business.status_approved') : $t('business.status_pending') }}
                  </span>
                  <span class="text-[11px] font-bold text-neutral-500">👁 {{ mb.view_count || 0 }} lượt xem Page</span>
                </div>
                <div class="font-extrabold text-sm sm:text-base text-neutral-900 dark:text-white truncate">{{ mb.name }}</div>
                <div class="text-xs text-neutral-500 truncate">{{ mb.province }} · {{ mb.sector }}</div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <NuxtLink
                  :to="localePath(`/settings?slug=${mb.slug}&tab=insights`)"
                  class="px-3.5 py-1.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition">
                  📊 Quản lý Page, Lượt xem &amp; Bảng giá →
                </NuxtLink>
                <NuxtLink
                  :to="localePath(`/business/${mb.slug}`)"
                  class="px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold text-neutral-800 dark:text-neutral-200 transition">
                  👁 Xem Page
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Thanh lọc theo lĩnh vực kiểu gạch chân 2px -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#181916]/12 dark:border-white/12">
        <div class="flex flex-wrap items-center gap-5">
          <button
            v-for="sec in sectors"
            :key="sec"
            type="button"
            @click="selectedSector = sec"
            :class="[
              'relative py-3 text-xs sm:text-[13px] uppercase tracking-wider transition-colors',
              selectedSector === sec
                ? 'font-extrabold text-[#181916] dark:text-white after:content-[\'\'] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#4e6b38] dark:after:bg-[#fbe454]'
                : 'font-semibold text-[#6e7066] dark:text-neutral-400 hover:text-[#181916] dark:hover:text-white',
            ]">
            {{ localizeSector(sec, locale) }}
          </button>
        </div>
        <div class="text-xs font-bold uppercase tracking-wider text-[#6e7066] dark:text-neutral-400 py-2">
          {{ filteredBusinesses.length }} {{ $t('business.count_unit') }}
        </div>
      </div>

      <!-- Empty state đẹp khi chưa có doanh nghiệp nào hợp tác -->
      <div
        v-if="!filteredBusinesses.length"
        class="rounded-[28px] bg-white dark:bg-[#181818] border border-dashed border-[#54713d]/35 dark:border-[#fbe454]/30 p-10 sm:p-14 text-center space-y-4">
        <div class="w-16 h-16 mx-auto rounded-full bg-[#54713d]/10 dark:bg-[#fbe454]/15 flex items-center justify-center text-[#54713d] dark:text-[#fbe454] font-black text-lg">
          B2B
        </div>
        <h2 class="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white">
          {{ $t('business.empty_title') }}
        </h2>
        <p class="text-sm text-neutral-600 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed">
          {{ $t('business.empty_desc') }}
        </p>
        <div class="flex flex-wrap justify-center gap-3 pt-2">
          <NuxtLink
            v-if="canPublish"
            :to="localePath('/business/onboarding')"
            class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-extrabold transition">
            + {{ $t('business.create_profile_cta') }} →
          </NuxtLink>
          <NuxtLink
            :to="localePath('/b2b')"
            class="px-5 py-2.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs sm:text-sm font-extrabold transition">
            {{ $t('business.learn_b2b_cta') }} →
          </NuxtLink>
        </div>
      </div>

      <!-- Danh sách Doanh nghiệp bố cục Split 40% Text / 60% Ảnh góc vuông 0px kiểu "CÁC DỰ ÁN NỔI BẬT" của 5bitagency -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <NuxtLink
          v-for="biz in filteredBusinesses"
          :key="biz.id"
          :to="localePath(`/business/${biz.slug}`)"
          class="group rounded-none bg-white dark:bg-[#151814] border border-[#181916]/12 dark:border-white/12 hover:border-[#4e6b38] dark:hover:border-[#fbe454] transition-colors flex flex-col sm:flex-row items-stretch">
          <div class="sm:w-[44%] p-5 sm:p-6 flex flex-col justify-between gap-4 order-2 sm:order-1">
            <div>
              <div class="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-widest text-[#4e6b38] dark:text-[#fbe454]">
                <span>{{ localizeSector(biz.sector, locale) }}</span>
                <span v-if="biz.ratingAvg">★ {{ biz.ratingAvg }}</span>
              </div>
              <h2 class="text-lg sm:text-xl font-bold uppercase tracking-tight text-[#181916] dark:text-white group-hover:text-[#4e6b38] dark:group-hover:text-[#fbe454] transition-colors mt-2 leading-snug">
                {{ biz.name }}
              </h2>
              <div class="h-[1px] w-full bg-[#4e6b38]/45 dark:bg-[#fbe454]/45 my-4" />
              <p class="text-xs sm:text-[13px] text-[#5e6057] dark:text-[#cfcfcf] line-clamp-2 leading-relaxed">
                {{ biz.address || biz.province }}
              </p>
            </div>
            <div class="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#4e6b38] dark:text-[#fbe454]">
              <span>{{ $t('business.view_profile') }}</span>
              <span>↗</span>
            </div>
          </div>

          <div class="sm:w-[56%] aspect-[16/11] sm:aspect-auto min-h-[210px] relative overflow-hidden bg-[#161e13] flex-shrink-0 order-1 sm:order-2">
            <img
              v-if="biz.cover_url || biz.logo_url"
              :src="biz.cover_url || biz.logo_url"
              :alt="biz.name"
              loading="lazy"
              class="w-full h-full object-cover vl-photo-zoom block" />
            <div v-else class="w-full h-full flex items-center justify-center text-white/75 text-xs font-bold">
              {{ biz.name }}
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
