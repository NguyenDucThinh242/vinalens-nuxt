<!--app/pages/ninh-binh-3d.vue-->
<script setup lang="ts">
useHead({
  title: 'Mùa Tiệc Ninh Bình 3D — Bản đồ Di sản & Đối tác',
});
</script>

<template>
  <div class="w-full min-h-[calc(100vh-64px)] bg-[#e8eee3] dark:bg-[#0d110e]">
    <ClientOnly>
      <NinhBinh3DMap :auto-enter3-d="true" />
      <template #fallback>
        <div class="w-full h-[calc(100vh-64px)] flex flex-col items-center justify-center gap-3 text-neutral-600 dark:text-neutral-300">
          <div class="w-10 h-10 rounded-full border-4 border-[#54713d] border-t-[#fbe454] animate-spin" />
          <p class="text-sm font-bold">Đang khởi tạo bản đồ Ninh Bình 3D...</p>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>
