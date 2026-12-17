<!--app/pages/categories.vue-->
<script setup lang="ts">
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';

const localePath = useLocalePath();

useHead({
  title: 'Chủ đề & 6 Vùng Việt Nam',
});

const topics = [
  { name: 'FOR YOU', slug: '', image: '/images/atlas/tuyen-quang-01.jpg', desc: 'Tổng hợp điểm đến đẹp nhất' },
  { name: 'Ẩm thực 6 vùng', slug: 'am-thuc', image: '/images/cuisine/dong-bang-song-hong-01.jpg', desc: 'Đặc sản & hương vị bản địa khắp Việt Nam' },
  { name: 'Lễ hội đặc sắc', slug: 'le-hoi', image: '/images/atlas/da-nang-04.jpg', desc: 'Lễ hội & không gian văn hoá khắp Việt Nam' },
];
</script>

<template>
  <div class="max-w-screen-2xl mx-auto px-3 lg:px-6 py-4 space-y-8">
    <section>
      <h1 class="text-2xl font-black mb-4">Chuyên mục chính</h1>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <NuxtLink
          v-for="t in topics"
          :key="t.name"
          :to="localePath(t.slug ? `/?category=${t.slug}` : '/')"
          class="group relative aspect-[16/9] rounded-[28px] overflow-hidden bg-neutral-900">
          <img :src="t.image" :alt="t.name" class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-6 flex flex-col justify-end text-white">
            <div class="text-xl font-bold">{{ t.name }}</div>
            <div class="text-xs text-white/80 mt-0.5">{{ t.desc }}</div>
          </div>
        </NuxtLink>
      </div>
    </section>

    <section>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-2xl font-black">6 Vùng Du lịch Việt Nam</h2>
        <NuxtLink :to="localePath('/lens')" class="text-sm font-bold text-[#54713d] dark:text-[#8fb573] hover:underline">
          Mở Bản đồ tương tác →
        </NuxtLink>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <NuxtLink
          v-for="region in VIETNAM_REGIONS"
          :key="region.slug"
          :to="localePath(`/regions/${region.slug}`)"
          class="group relative aspect-[4/3] rounded-[28px] overflow-hidden bg-neutral-900">
          <img :src="region.heroImage" :alt="region.name" class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-6 flex flex-col justify-end text-white">
            <div class="text-xl font-bold">{{ region.name }}</div>
            <div class="text-xs text-white/80 mt-1">{{ region.provinces.length }} tỉnh thành · {{ region.desc }}</div>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
