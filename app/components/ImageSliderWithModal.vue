<!--app/components/ImageSliderWithModal.vue-->
<script setup lang="ts">
const props = defineProps<{
  modelValue?: boolean;
  product?: any;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const activeIdx = ref(0);

const images = computed(() => {
  const fromArray = Array.isArray(props.product?.images) ? props.product.images : [];
  const mainImage = props.product?.image?.sourceUrl ? [props.product.image.sourceUrl] : [];
  const additionalImages = props.product?.galleryImages?.nodes?.map((image: any) => image.sourceUrl) || [];
  return Array.from(new Set([...fromArray, ...mainImage, ...additionalImages].filter(Boolean)));
});

const close = () => emit('update:modelValue', false);
const prev = () => {
  if (images.value.length <= 1) return;
  activeIdx.value = (activeIdx.value - 1 + images.value.length) % images.value.length;
};
const next = () => {
  if (images.value.length <= 1) return;
  activeIdx.value = (activeIdx.value + 1) % images.value.length;
};

watch(
  () => props.modelValue,
  (open) => {
    if (open) activeIdx.value = 0;
  }
);

const onKeyDown = (e: KeyboardEvent) => {
  if (!props.modelValue) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowLeft') prev();
  else if (e.key === 'ArrowRight') next();
};

onMounted(() => window.addEventListener('keydown', onKeyDown));
onUnmounted(() => window.removeEventListener('keydown', onKeyDown));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue && images.length"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      class="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none"
      @click.self="close">
      <button
        type="button"
        @click="close"
        aria-label="Đóng xem ảnh"
        class="fixed top-4 right-4 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-neutral-900 shadow-lg flex items-center justify-center transition active:scale-95">
        <UIcon name="i-iconamoon-close" size="20" />
      </button>

      <button
        v-if="images.length > 1"
        type="button"
        @click.stop="prev"
        aria-label="Ảnh trước"
        class="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-neutral-900 shadow-lg flex items-center justify-center text-xl font-bold transition active:scale-95">
        ‹
      </button>

      <div class="relative flex flex-col items-center justify-center max-w-[95vw] max-h-[92vh]" @click.stop>
        <img
          :src="images[activeIdx]"
          :alt="product?.name || 'Ảnh phóng to VINALENS'"
          class="max-w-[94vw] max-h-[86vh] w-auto h-auto object-contain rounded-2xl shadow-2xl"
          draggable="false" />
        <div
          v-if="product?.name"
          class="mt-3 px-4 py-1.5 rounded-full bg-white/10 text-white/90 text-xs font-semibold backdrop-blur-sm max-w-[90vw] truncate">
          {{ product.name }}
          <span v-if="images.length > 1" class="ml-2 text-white/60">({{ activeIdx + 1 }}/{{ images.length }})</span>
        </div>
      </div>

      <button
        v-if="images.length > 1"
        type="button"
        @click.stop="next"
        aria-label="Ảnh tiếp theo"
        class="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-neutral-900 shadow-lg flex items-center justify-center text-xl font-bold transition active:scale-95">
        ›
      </button>
    </div>
  </Teleport>
</template>
