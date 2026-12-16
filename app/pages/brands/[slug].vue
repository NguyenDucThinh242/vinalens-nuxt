<script setup lang="ts">
import { ENTERPRISE_BRANDS } from '~/data/brands';

const route = useRoute();
const localePath = useLocalePath();

const brand = computed(() => ENTERPRISE_BRANDS.find((b) => b.slug === route.params.slug?.toString()) || null);

useHead(() => ({
  title: brand.value ? `${brand.value.name} — Điểm đến & Thương hiệu` : 'Không tìm thấy doanh nghiệp',
}));

const activeImage = ref<string | null>(null);
</script>

<template>
  <div v-if="!brand" class="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
    <h1 class="text-2xl font-bold">Không tìm thấy hồ sơ doanh nghiệp này</h1>
    <NuxtLink :to="localePath('/brands')" class="inline-block px-5 py-2.5 rounded-full bg-[#54713d] text-white text-sm font-bold">
      ← Quay lại Danh sách Doanh nghiệp
    </NuxtLink>
  </div>

  <div v-else class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-5 lg:px-8 pt-3 pb-16">
    <div class="max-w-7xl mx-auto space-y-8">
      <!-- Breadcrumb -->
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
        <NuxtLink :to="localePath('/brands')" class="hover:text-[#54713d] dark:hover:text-[#fbe454] transition">
          ← Tất cả Điểm đến &amp; Doanh nghiệp
        </NuxtLink>
        <span>{{ brand.province }} · {{ brand.region }}</span>
      </div>

      <!-- Brand Showcase Header -->
      <section class="rounded-[28px] sm:rounded-[34px] overflow-hidden bg-gradient-to-br from-[#233318] via-[#3f572c] to-[#54713d] text-white shadow-xl border border-white/10 grid grid-cols-1 lg:grid-cols-12">
        <div class="lg:col-span-6 p-6 sm:p-9 lg:p-11 flex flex-col justify-between gap-6">
          <div class="space-y-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-[11px] font-extrabold uppercase tracking-wider">
                {{ brand.sector }}
              </span>
              <span class="px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold">
                {{ brand.province }}
              </span>
            </div>

            <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {{ brand.name }}
            </h1>
            <p class="text-sm sm:text-base font-medium text-[#fbe454]">
              {{ brand.tagline }}
            </p>
            <p class="text-sm text-white/85 leading-relaxed">
              {{ brand.story }}
            </p>
          </div>

          <div class="space-y-3 pt-2 border-t border-white/15">
            <div class="text-xs text-white/75">
              Gói triển khai: <strong class="text-white">{{ brand.packageTier }}</strong>
            </div>
            <div class="flex flex-wrap gap-3">
              <NuxtLink
                :to="localePath(brand.websiteUrl)"
                class="px-5 py-2.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs sm:text-sm font-extrabold transition active:scale-95">
                {{ brand.websiteLabel }} →
              </NuxtLink>
              <NuxtLink
                :to="localePath('/b2b')"
                class="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs sm:text-sm font-bold transition">
                Xem các gói Branding B2B
              </NuxtLink>
            </div>
          </div>
        </div>

        <div class="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px]">
          <img
            :src="brand.coverImage"
            :alt="brand.name"
            class="w-full h-full object-cover block" />
        </div>
      </section>

      <!-- Bộ ảnh Branding độc quyền của doanh nghiệp này -->
      <section class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white">
              Bộ ảnh Truyền thông Thương hiệu ({{ brand.mediaAssets.length }} ảnh)
            </h2>
            <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
              Toàn bộ tư liệu hình ảnh thuộc quyền sở hữu của {{ brand.name }} — không lẫn bài đăng từ người dùng khác.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <button
            v-for="(asset, idx) in brand.mediaAssets"
            :key="idx"
            type="button"
            @click="activeImage = asset.url"
            class="group text-left rounded-2xl overflow-hidden bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/[0.08] shadow-sm hover:shadow-lg transition-all vl-card-lift">
            <div class="aspect-[4/3] overflow-hidden bg-neutral-200 dark:bg-neutral-800">
              <img
                :src="asset.url"
                :alt="asset.caption"
                loading="lazy"
                class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
            </div>
            <div class="p-4">
              <div class="text-xs font-bold text-[#54713d] dark:text-[#8fb573] mb-1">Ảnh Branding #{{ idx + 1 }}</div>
              <p class="text-sm font-semibold text-neutral-800 dark:text-neutral-200 line-clamp-2">{{ asset.caption }}</p>
            </div>
          </button>
        </div>
      </section>
    </div>

    <!-- Lightbox xem ảnh phóng to -->
    <div
      v-if="activeImage"
      @click="activeImage = null"
      class="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out">
      <img :src="activeImage" alt="Brand preview" class="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain" />
    </div>
  </div>
</template>
