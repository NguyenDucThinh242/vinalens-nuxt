<!--app/pages/provinces/[slug].vue-->
<script setup lang="ts">
import { findProvinceBySlug } from '~/data/vietnamRegions';
import { useAccountRole } from '~/composables/useAccountRole';

const route = useRoute();
const localePath = useLocalePath();
const { canPublish } = useAccountRole();

const found = computed(() => findProvinceBySlug(route.params.slug.toString()));
const provincePosts = ref<any[]>([]);

useHead(() => ({
  title: found.value ? found.value.province.name : 'Tỉnh thành Việt Nam',
}));

onMounted(async () => {
  if (!found.value) return;
  const res: any = await $fetch('/api/products', { query: { province: found.value.province.name } });
  provincePosts.value = res.products.nodes || [];
});
</script>

<template>
  <div v-if="!found" class="max-w-3xl mx-auto p-8 text-center">
    <h1 class="text-2xl font-bold mb-3">Không tìm thấy thông tin tỉnh thành này</h1>
    <NuxtLink :to="localePath('/lens')" class="text-[#54713d] dark:text-[#8fb573] font-semibold hover:underline">← Quay lại Bản đồ 6 vùng</NuxtLink>
  </div>

  <div v-else class="max-w-screen-xl mx-auto px-4 lg:px-8 py-4 space-y-8">
    <nav class="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
      <NuxtLink :to="localePath('/')" class="hover:text-neutral-900 dark:hover:text-white">Trang chủ</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath('/lens')" class="hover:text-neutral-900 dark:hover:text-white">Điểm đến</NuxtLink>
      <span>/</span>
      <NuxtLink :to="localePath(`/regions/${found.region.slug}`)" class="hover:text-neutral-900 dark:hover:text-white">{{ found.region.name }}</NuxtLink>
      <span>/</span>
      <span class="text-neutral-900 dark:text-white font-semibold">{{ found.province.name }}</span>
    </nav>

    <!-- Hero Banner -->
    <div class="relative rounded-[32px] overflow-hidden bg-neutral-900 min-h-[280px] lg:min-h-[340px] flex items-end vl-hero-enter">
      <img :src="found.province.image" :alt="found.province.name" class="absolute inset-0 w-full h-full object-cover opacity-80" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15"></div>
      <div class="relative z-10 p-6 lg:p-10 max-w-3xl text-white">
        <h1 class="text-3xl lg:text-5xl font-black tracking-tight mb-3">{{ found.province.name }}</h1>
        <p class="text-sm lg:text-base text-white/90 leading-relaxed mb-5">{{ found.province.tagline }}</p>
        <div class="flex flex-wrap gap-2.5">
          <NuxtLink
            v-if="canPublish"
            :to="localePath(`/create?province=${encodeURIComponent(found.province.name)}&region=${encodeURIComponent(found.region.name)}`)"
            class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-bold transition-colors active:scale-95">
            + Đăng ảnh cho {{ found.province.name }}
          </NuxtLink>
          <NuxtLink
            v-else
            :to="localePath('/b2b')"
            class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-bold transition-colors active:scale-95">
            Hợp tác B2B tại {{ found.province.name }} →
          </NuxtLink>
          <NuxtLink
            :to="localePath(`/?province=${encodeURIComponent(found.province.name)}`)"
            class="px-5 py-2.5 rounded-full bg-white/95 hover:bg-white text-[#111111] text-xs sm:text-sm font-bold transition-colors active:scale-95">
            Xem trên lưới trang chủ
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- 3 thẻ thông tin du lịch -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 shadow-sm">
        <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Thời điểm tốt nhất</div>
        <div class="text-sm font-bold text-neutral-900 dark:text-white">{{ found.province.bestTime }}</div>
      </div>
      <div class="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 shadow-sm">
        <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Khí hậu & Thời tiết</div>
        <div class="text-sm font-medium text-neutral-700 dark:text-neutral-300">{{ found.province.climate }}</div>
      </div>
      <div class="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 shadow-sm">
        <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Cách di chuyển</div>
        <div class="text-sm font-medium text-neutral-700 dark:text-neutral-300">{{ found.province.transport }}</div>
      </div>
    </div>

    <!-- Về tỉnh thành & Điểm tham quan -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-7 space-y-5">
        <div>
          <h2 class="text-2xl font-bold text-neutral-900 dark:text-white mb-2">Về {{ found.province.name }}</h2>
          <p class="text-sm lg:text-base leading-relaxed text-neutral-700 dark:text-neutral-300">{{ found.province.about }}</p>
        </div>
        <div>
          <h3 class="text-lg font-bold text-neutral-900 dark:text-white mb-3">Các điểm tham quan nổi bật</h3>
          <ul class="space-y-3">
            <li
              v-for="item in found.province.highlights"
              :key="item.name"
              class="rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-4">
              <div class="font-bold text-sm text-neutral-900 dark:text-white">{{ item.name }}</div>
              <div class="text-xs text-neutral-600 dark:text-neutral-400 mt-1">{{ item.desc }}</div>
            </li>
          </ul>
        </div>
      </div>

      <div class="lg:col-span-5 rounded-[24px] overflow-hidden bg-[#f6f6f3] dark:bg-neutral-900 aspect-[4/3]">
        <img :src="found.province.galleryImages?.[1] || found.province.image" :alt="found.province.name" class="w-full h-full object-cover" />
      </div>
    </div>

    <!-- Bộ sưu tập ảnh của tỉnh -->
    <section v-if="found.province.galleryImages?.length">
      <h2 class="text-xl font-bold text-neutral-900 dark:text-white mb-3">
        Khoảnh khắc đẹp tại {{ found.province.name }}
      </h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        <div
          v-for="(img, idx) in found.province.galleryImages"
          :key="img"
          class="overflow-hidden rounded-2xl aspect-[4/3] bg-neutral-100 dark:bg-neutral-900">
          <img
            :src="img"
            :alt="`${found.province.name} ${idx + 1}`"
            loading="lazy"
            class="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
        </div>
      </div>
    </section>

    <!-- Ghim Pinterest của tỉnh này -->
    <section>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-bold text-neutral-900 dark:text-white">Ghim ảnh tại {{ found.province.name }}</h2>
        <NuxtLink
          v-if="canPublish"
          :to="localePath(`/create?province=${encodeURIComponent(found.province.name)}&region=${encodeURIComponent(found.region.name)}`)"
          class="text-xs font-bold text-[#54713d] dark:text-[#8fb573] hover:underline">
          + Tự đăng ảnh mới
        </NuxtLink>
      </div>
      <div v-if="provincePosts.length" class="columns-2 md:columns-3 lg:columns-4 gap-4">
        <ProductCard :products="provincePosts" />
      </div>
      <div v-else class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center text-sm text-neutral-500">
        Chưa có bài ghim nào riêng cho {{ found.province.name }}.
        <template v-if="canPublish">
          Bạn có thể bấm
          <NuxtLink :to="localePath(`/create?province=${encodeURIComponent(found.province.name)}&region=${encodeURIComponent(found.region.name)}`)" class="font-bold text-[#54713d] dark:text-[#8fb573] underline">
            Đăng ảnh cho {{ found.province.name }}
          </NuxtLink>
          để tự thêm ảnh bạn kiếm được!
        </template>
      </div>
    </section>
  </div>
</template>
