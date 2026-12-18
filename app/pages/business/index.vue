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
      <!-- Hero Không gian Doanh nghiệp chuẩn Taste Skill 2.5 -->
      <section class="vl-hero-enter rounded-[28px] sm:rounded-[32px] bg-[#1f2e16] dark:bg-[#172311] text-white p-6 sm:p-9 lg:p-11 ring-1 ring-white/12 shadow-[0_16px_40px_-16px_rgba(24,25,22,0.32)]">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="space-y-3 max-w-2xl">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/15 text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">
              {{ $t('business.directory_badge') }}
            </span>
            <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {{ $t('business.directory_title') }}
            </h1>
            <p class="text-sm sm:text-base text-white/85 leading-relaxed">
              {{ $t('business.directory_desc') }}
            </p>
          </div>
          <div class="flex flex-wrap gap-3 flex-shrink-0">
            <NuxtLink
              v-if="canPublish"
              :to="localePath('/business/onboarding')"
              class="px-5 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] font-extrabold text-xs sm:text-sm transition active:scale-95">
              + {{ $t('business.create_profile_cta') }} →
            </NuxtLink>
            <NuxtLink
              v-else
              :to="localePath('/b2b')"
              class="px-5 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] font-extrabold text-xs sm:text-sm transition active:scale-95">
              {{ $t('business.learn_b2b_cta') }} →
            </NuxtLink>
            <NuxtLink
              :to="localePath('/lens')"
              class="px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs sm:text-sm transition">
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

      <!-- Thanh lọc theo lĩnh vực -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            v-for="sec in sectors"
            :key="sec"
            type="button"
            @click="selectedSector = sec"
            :class="[
              'px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition active:scale-95',
              selectedSector === sec
                ? 'bg-[#54713d] text-white shadow-sm'
                : 'bg-white dark:bg-[#1a1a1a] text-neutral-700 dark:text-neutral-300 border border-black/[0.06] dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800',
            ]">
            {{ localizeSector(sec, locale) }}
          </button>
        </div>
        <div class="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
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

      <!-- Danh sách Doanh nghiệp đã duyệt -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <NuxtLink
          v-for="biz in filteredBusinesses"
          :key="biz.id"
          :to="localePath(`/business/${biz.slug}`)"
          class="group rounded-[26px] overflow-hidden bg-white dark:bg-[#171a16] border border-[#181916]/[0.08] dark:border-white/[0.08] shadow-[0_2px_10px_rgba(24,25,22,0.03)] hover:shadow-[0_16px_36px_-12px_rgba(24,25,22,0.14)] hover:border-[#4e6b38]/40 vl-card-lift flex flex-col sm:flex-row">
          <div class="sm:w-2/5 aspect-[16/10] sm:aspect-auto relative overflow-hidden bg-[#1f2e16] flex-shrink-0">
            <img
              v-if="biz.cover_url || biz.logo_url"
              :src="biz.cover_url || biz.logo_url"
              :alt="biz.name"
              loading="lazy"
              class="w-full h-full object-cover vl-photo-zoom" />
            <div v-else class="w-full h-full flex items-center justify-center text-white/75 text-xs font-bold">
              {{ biz.name }}
            </div>
            <span
              v-if="biz.ratingAvg"
              class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 text-[#fbe454] text-[11px] font-black">
              ★ {{ biz.ratingAvg }} ({{ biz.reviewCount }})
            </span>
          </div>

          <div class="p-5 sm:p-6 flex flex-col justify-between flex-1 gap-4">
            <div class="space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#8fb573]">
                  {{ localizeSector(biz.sector, locale) }}
                </span>
                <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {{ biz.province }}
                </span>
              </div>
              <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white group-hover:text-[#54713d] dark:group-hover:text-[#fbe454] transition-colors">
                {{ biz.name }}
              </h2>
              <p v-if="biz.address" class="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">
                {{ biz.address }}
              </p>
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-[#181916]/[0.06] dark:border-white/[0.07] text-xs font-extrabold text-[#4e6b38] dark:text-[#fbe454]">
              <span>{{ $t('business.view_profile') }}</span>
              <span class="vl-arrow">→</span>
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
