<script setup lang="ts">
import { findB2BPackage } from '~/data/b2bPackages';

const route = useRoute();
const localePath = useLocalePath();
const { locale, t } = useI18n();

const pkg = computed(() => findB2BPackage(String(route.params.goi || ''), locale.value));

useHead(() => ({
  title: pkg.value
    ? `${pkg.value.code} ${pkg.value.name} · ${t('b2b.demo_badge')} | VINALENS B2B`
    : 'VINALENS B2B',
}));
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 lg:px-8 py-6 space-y-6">
    <!-- Top bar: Quay lại + Badge Ví dụ minh hoạ -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <NuxtLink
        :to="localePath('/b2b')"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#1a1a1a] border border-black/[0.08] dark:border-white/[0.1] text-sm font-bold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
        <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
        <span>{{ $t('general.go_back') }}</span>
      </NuxtLink>

      <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-800 dark:text-[#fbe454] text-xs font-extrabold uppercase tracking-wider">
        <UIcon name="i-heroicons-sparkles" class="w-4 h-4" />
        <span>{{ $t('b2b.demo_badge') }}</span>
      </span>
    </div>

    <!-- Missing package fallback -->
    <div
      v-if="!pkg"
      class="rounded-3xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-10 text-center space-y-4">
      <h1 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('b2b.demo_not_found') }}</h1>
      <NuxtLink
        :to="localePath('/b2b')"
        class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#54713d] text-white text-sm font-bold">
        <span>{{ $t('b2b.back_to_packages') }}</span>
      </NuxtLink>
    </div>

    <!-- Demo content -->
    <template v-else>
      <!-- Banner cảnh báo rõ không phải doanh nghiệp thật -->
      <div class="rounded-2xl border border-amber-400/40 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 flex items-start gap-3">
        <UIcon name="i-heroicons-information-circle" class="w-5 h-5 text-amber-700 dark:text-[#fbe454] flex-shrink-0 mt-0.5" />
        <p class="text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-100 leading-relaxed">
          <strong class="font-extrabold uppercase tracking-wide mr-1">[{{ $t('b2b.demo_badge') }}]</strong>
          {{ $t('b2b.demo_notice') }}
        </p>
      </div>

      <!-- Hero card -->
      <section class="relative overflow-hidden rounded-[32px] bg-[#1a2613] text-white border border-white/10 shadow-lg">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between space-y-5">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-3 py-1 rounded-full bg-white/15 text-[#fbe454] text-[11px] font-extrabold uppercase tracking-wider">
                  {{ pkg.code }} / {{ pkg.tier }}
                </span>
                <span class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1a2613] text-[11px] font-extrabold">
                  {{ pkg.price }} {{ pkg.priceUnit || '' }}
                </span>
              </div>
              <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {{ pkg.demo.headline }}
              </h1>
              <p class="text-sm sm:text-base text-white/85 leading-relaxed">
                {{ pkg.demo.subtitle }}
              </p>
            </div>

            <div class="pt-2 border-t border-white/15">
              <div class="text-xs uppercase tracking-wider font-bold text-[#fbe454] mb-2">
                {{ $t('b2b.demo_deliverables') }}
              </div>
              <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-white/90">
                <li v-for="(item, idx) in pkg.deliverables" :key="idx" class="flex items-start gap-2">
                  <UIcon name="i-heroicons-check-circle" class="w-4 h-4 text-[#fbe454] flex-shrink-0 mt-0.5" />
                  <span class="leading-relaxed">{{ item }}</span>
                </li>
              </ul>
            </div>
          </div>

          <div class="lg:col-span-5 relative min-h-[260px]">
            <img :src="pkg.image" :alt="pkg.name" class="w-full h-full object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-[#1a2613] via-transparent to-black/25"></div>
            <div class="absolute bottom-4 left-4 right-4 rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 p-3.5">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">
                {{ $t('b2b.demo_badge') }} · {{ $t('b2b.demo_visual_sub') }}
              </div>
              <div class="text-sm font-bold text-white mt-0.5">{{ pkg.name }} — {{ pkg.goal }}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Khối 1: Mẫu Profile & Trụ cột câu chuyện -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
              <UIcon name="i-heroicons-building-storefront" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
              <span>{{ $t('b2b.demo_section_profile') }}</span>
            </h2>
            <span class="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
              {{ $t('b2b.demo_badge') }}
            </span>
          </div>

          <div class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 space-y-3">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 class="text-lg font-extrabold text-neutral-900 dark:text-white">
                  {{ pkg.demo.sampleProfile.displayName }}
                </h3>
                <div class="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                  {{ pkg.demo.sampleProfile.sector }} · {{ pkg.demo.sampleProfile.province }}
                </div>
              </div>
              <span class="px-3 py-1 rounded-full bg-[#54713d] text-white text-xs font-bold">
                {{ pkg.demo.sampleProfile.storyScore }}
              </span>
            </div>

            <p class="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {{ pkg.demo.sampleProfile.summary }}
            </p>

            <div class="space-y-2 pt-1">
              <div v-for="(angle, idx) in pkg.demo.sampleProfile.contentAngle" :key="idx" class="flex items-start gap-2.5 text-xs sm:text-sm text-neutral-800 dark:text-neutral-200">
                <span class="w-5 h-5 rounded-full bg-[#54713d]/15 dark:bg-[#fbe454]/20 text-[#54713d] dark:text-[#fbe454] font-extrabold text-[11px] flex items-center justify-center flex-shrink-0">
                  {{ idx + 1 }}
                </span>
                <span class="leading-relaxed">{{ angle }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Khối 2: Báo cáo & chỉ số mẫu -->
        <div class="lg:col-span-5 rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
          <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-chart-bar" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
            <span>{{ $t('b2b.demo_section_metrics') }}</span>
          </h2>
          <div class="space-y-3">
            <div
              v-for="metric in pkg.demo.analyticsReport"
              :key="metric.label"
              class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 flex items-center justify-between gap-4">
              <div>
                <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                  {{ metric.label }}
                </div>
                <div class="text-xs text-neutral-700 dark:text-neutral-300 mt-1">{{ metric.note }}</div>
              </div>
              <div class="text-xl sm:text-2xl font-black text-[#54713d] dark:text-[#fbe454] flex-shrink-0">
                {{ metric.value }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Khối 3: Storyboard Video / Media bàn giao -->
      <section class="rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
        <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
          <UIcon name="i-heroicons-film" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
          <span>{{ $t('b2b.demo_section_media') }}</span>
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            v-for="scene in pkg.demo.videoDeliverables"
            :key="scene.timecode"
            class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-0.5 rounded-full bg-[#54713d] text-white text-[11px] font-bold">
                {{ scene.timecode }}
              </span>
              <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">{{ scene.channel }}</span>
            </div>
            <h3 class="text-sm font-extrabold text-neutral-900 dark:text-white">{{ scene.shotTitle }}</h3>
            <p class="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">{{ scene.visualNote }}</p>
          </div>
        </div>
      </section>

      <!-- Khối 4: Story Page & Lộ trình triển khai -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
          <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-document-text" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
            <span>{{ $t('b2b.demo_section_story') }}</span>
          </h2>
          <div class="space-y-3">
            <div
              v-for="sec in pkg.demo.storyPagePreview"
              :key="sec.label"
              class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 space-y-1.5">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
                {{ sec.label }}
              </div>
              <h3 class="text-sm font-extrabold text-neutral-900 dark:text-white">{{ sec.headline }}</h3>
              <p class="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{{ sec.body }}</p>
            </div>
          </div>
        </div>

        <div class="rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4 flex flex-col justify-between">
          <div class="space-y-4">
            <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
              <UIcon name="i-heroicons-calendar-days" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
              <span>{{ $t('b2b.demo_section_roadmap') }}</span>
            </h2>
            <ol class="space-y-2.5">
              <li
                v-for="(step, idx) in pkg.demo.roadmapHighlights"
                :key="idx"
                class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] px-4 py-3 text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200 leading-relaxed">
                {{ step }}
              </li>
            </ol>
          </div>

          <p v-if="pkg.note" class="text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 rounded-xl px-3.5 py-2.5 border border-amber-300/50">
            {{ pkg.note }}
          </p>
        </div>
      </section>

      <!-- Footer actions: Quay lại + CTA Đăng ký / Đặt lịch -->
      <section class="rounded-[28px] bg-gradient-to-r from-[#233318] to-[#54713d] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div class="space-y-1">
          <div class="text-xs font-extrabold uppercase tracking-wider text-[#fbe454]">
            {{ pkg.code }} · {{ pkg.name }} ({{ pkg.price }}{{ pkg.priceUnit ? ` ${pkg.priceUnit}` : '' }})
          </div>
          <h2 class="text-xl sm:text-2xl font-extrabold">{{ pkg.goal }}</h2>
        </div>

        <div class="flex flex-wrap items-center gap-3 flex-shrink-0">
          <NuxtLink
            :to="localePath('/b2b')"
            class="px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition">
            {{ $t('general.go_back') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath({ path: '/b2b', query: { pkg: pkg.slug }, hash: '#brief-form' })"
            class="px-6 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d83a] text-[#1a2613] font-extrabold text-sm shadow transition flex items-center gap-1.5">
            <span>{{ $t('b2b.register_package') }}</span>
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>
