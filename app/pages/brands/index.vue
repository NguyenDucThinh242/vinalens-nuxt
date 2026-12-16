<script setup lang="ts">
import { ENTERPRISE_BRANDS } from '~/data/brands';

const localePath = useLocalePath();

useHead({
  title: 'Điểm đến & Doanh nghiệp Đối tác - VINALENS',
  meta: [
    {
      name: 'description',
      content:
        'Khám phá các doanh nghiệp, khu nghỉ dưỡng, làng nghề và đơn vị lữ hành chính hãng sở hữu bộ ảnh truyền thông riêng trên hệ sinh thái VINALENS.',
    },
  ],
});

const sectors = ['Tất cả', 'Resort & Lưu trú', 'Làng nghề & Thủ công', 'Tour & Trải nghiệm', 'Văn hóa & Đặc sản'] as const;
const selectedSector = ref<string>('Tất cả');

const filteredBrands = computed(() => {
  if (selectedSector.value === 'Tất cả') return ENTERPRISE_BRANDS;
  return ENTERPRISE_BRANDS.filter((b) => b.sector === selectedSector.value);
});
</script>

<template>
  <div class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-5 lg:px-8 pt-3 pb-16">
    <div class="max-w-7xl mx-auto space-y-8">
      <!-- Hero giới thiệu Không gian Doanh nghiệp & Điểm đến chọn lọc -->
      <section class="rounded-[28px] sm:rounded-[34px] bg-gradient-to-br from-[#233318] via-[#3f572c] to-[#54713d] text-white p-6 sm:p-9 lg:p-11 border border-white/10 shadow-lg">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="space-y-3 max-w-2xl">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/15 text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">
              Điểm đến chính hãng · Business Directory
            </span>
            <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Doanh nghiệp địa phương &amp; Những điểm đến đáng đi
            </h1>
            <p class="text-sm sm:text-base text-white/85 leading-relaxed">
              Mỗi doanh nghiệp sở hữu một không gian câu chuyện và bộ ảnh truyền thông riêng biệt — giúp du khách chọn đúng nơi để trải nghiệm, không bị loãng bởi bài đăng tự phát.
            </p>
          </div>
          <div class="flex flex-wrap gap-3 flex-shrink-0">
            <NuxtLink
              :to="localePath('/b2b')"
              class="px-5 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] font-extrabold text-xs sm:text-sm transition active:scale-95">
              Đưa Doanh nghiệp lên VINALENS →
            </NuxtLink>
            <NuxtLink
              :to="localePath('/lens')"
              class="px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs sm:text-sm transition">
              Xem Bản đồ 34 tỉnh
            </NuxtLink>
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
            {{ sec }}
          </button>
        </div>
        <div class="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {{ filteredBrands.length }} doanh nghiệp đang hiển thị
        </div>
      </div>

      <!-- Danh sách thẻ Doanh nghiệp -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-6">
        <NuxtLink
          v-for="brand in filteredBrands"
          :key="brand.slug"
          :to="localePath(`/brands/${brand.slug}`)"
          class="group rounded-[28px] overflow-hidden bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/[0.08] shadow-sm hover:shadow-xl transition-all duration-300 vl-card-lift flex flex-col sm:flex-row">
          <div class="sm:w-2/5 aspect-[16/10] sm:aspect-auto relative overflow-hidden bg-[#233318] flex-shrink-0">
            <img
              :src="brand.coverImage"
              :alt="brand.name"
              loading="lazy"
              class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <span class="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[#fbe454] text-[10px] font-extrabold uppercase tracking-wider">
                {{ brand.mediaAssets.length }} ảnh Branding
              </span>
            </div>
          </div>

          <div class="p-5 sm:p-6 flex flex-col justify-between flex-1 gap-4">
            <div class="space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#8fb573]">
                  {{ brand.sector }}
                </span>
                <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {{ brand.province }}
                </span>
              </div>
              <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white group-hover:text-[#54713d] dark:group-hover:text-[#fbe454] transition-colors">
                {{ brand.name }}
              </h2>
              <p class="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                {{ brand.tagline }}
              </p>
            </div>

            <div class="flex items-center justify-between pt-3 border-t border-black/[0.06] dark:border-white/[0.07]">
              <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 truncate max-w-[60%]">
                {{ brand.packageTier }}
              </span>
              <span class="inline-flex items-center gap-1 text-xs font-extrabold text-[#54713d] dark:text-[#fbe454]">
                <span>Xem hồ sơ &amp; ảnh</span>
                <span aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
