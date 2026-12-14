<!--app/pages/lens.vue-->
<script setup lang="ts">
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';

const localePath = useLocalePath();

useHead({
  title: 'Lens - Bản đồ 6 vùng Việt Nam',
});

const selectedIndex = ref(3); // Mặc định: Nam Trung Bộ & Tây Nguyên giống ảnh mẫu
const allPosts = ref<any[]>([]);

onMounted(async () => {
  const res: any = await $fetch('/api/products');
  allPosts.value = res.products.nodes || [];
});

const currentRegion = computed(() => VIETNAM_REGIONS[selectedIndex.value] || VIETNAM_REGIONS[0]);

const regionPosts = computed(() => {
  const name = currentRegion.value.name.toLowerCase();
  return allPosts.value.filter(
    (p) =>
      p.region?.toLowerCase().includes(name) ||
      name.includes((p.region || '').toLowerCase()) ||
      currentRegion.value.provinces.some((prov) => (p.province || p.location || '').toLowerCase().includes(prov.name.toLowerCase()))
  );
});

const collageImages = computed(() => {
  const fromPosts = regionPosts.value.map((p) => p.image?.sourceUrl).filter(Boolean);
  const merged = [...fromPosts, ...currentRegion.value.galleryImages];
  return merged.slice(0, 5);
});
</script>

<template>
  <div class="max-w-screen-2xl mx-auto px-3 lg:px-6 py-4">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <!-- Cột trái: Bản đồ tương tác 6 vùng + 6 nút chọn vùng -->
      <div class="lg:col-span-5 rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-5 flex flex-col justify-between shadow-sm">
        <div>
          <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-800 dark:text-red-400 mb-3">
            <UIcon name="i-iconamoon-location-pin-fill" size="16" />
            <span>KHÁM PHÁ TƯƠNG TÁC</span>
          </div>

          <div class="rounded-2xl bg-[#fbf6f1] dark:bg-neutral-950/80 p-4 border border-neutral-200/50 dark:border-neutral-800">
            <VietnamMapSvg v-model="selectedIndex" />
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 mt-4">
          <button
            v-for="reg in VIETNAM_REGIONS"
            :key="reg.slug"
            type="button"
            @click="selectedIndex = reg.index"
            :class="[
              'px-2.5 py-2.5 rounded-2xl text-[11px] font-bold leading-tight text-center transition active:scale-[0.98]',
              selectedIndex === reg.index
                ? 'bg-[#8b1d1d] text-white shadow'
                : 'bg-[#f4efe9] text-neutral-700 hover:bg-[#ebe3da] dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700',
            ]">
            {{ reg.shortName }}
          </button>
        </div>
      </div>

      <!-- Cột phải: Collage ảnh + mô tả vùng + danh sách tỉnh + Xem hướng dẫn -->
      <div class="lg:col-span-7 rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-5 flex flex-col justify-between shadow-sm">
        <div class="space-y-2.5">
          <NuxtLink :to="localePath(`/regions/${currentRegion.slug}`)" class="block overflow-hidden rounded-2xl aspect-[16/7] bg-neutral-100 dark:bg-neutral-800 group">
            <img :src="collageImages[0]" :alt="currentRegion.name" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
          </NuxtLink>
          <div class="grid grid-cols-2 gap-2.5">
            <div
              v-for="(img, idx) in collageImages.slice(1, 5)"
              :key="idx"
              class="overflow-hidden rounded-xl aspect-[16/9] bg-neutral-100 dark:bg-neutral-800">
              <img :src="img" :alt="currentRegion.name" class="w-full h-full object-cover" />
            </div>
          </div>
        </div>

        <div class="pt-5">
          <h1 class="text-2xl font-bold text-neutral-900 dark:text-white">{{ currentRegion.name }}</h1>
          <p class="text-sm text-neutral-600 dark:text-neutral-300 mt-1.5 leading-relaxed">
            {{ currentRegion.desc }}
          </p>

          <div class="flex flex-wrap items-center gap-1.5 mt-3 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            <template v-for="(prov, i) in currentRegion.provinces" :key="prov.slug">
              <NuxtLink
                :to="localePath(`/provinces/${prov.slug}`)"
                class="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-red-800 hover:text-white dark:hover:bg-red-700 transition">
                {{ prov.name }}
              </NuxtLink>
              <span v-if="i < currentRegion.provinces.length - 1" class="text-neutral-300 dark:text-neutral-700">·</span>
            </template>
          </div>

          <div class="flex items-center justify-between pt-4 mt-4 border-t border-neutral-200 dark:border-neutral-800">
            <span class="text-xs text-neutral-500 dark:text-neutral-400">
              {{ regionPosts.length }} bài ghim trong vùng này
            </span>
            <NuxtLink
              :to="localePath(`/regions/${currentRegion.slug}`)"
              class="text-sm font-bold text-red-800 dark:text-red-400 hover:underline flex items-center gap-1">
              <span>Xem hướng dẫn</span>
              <span>→</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
