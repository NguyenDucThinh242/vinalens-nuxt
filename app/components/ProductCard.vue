<!--app/components/ProductCard.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { getEffectFilterClass } from '~/utils/imageEffects';

const localePath = useLocalePath();
const { wishlist, toggleWishlist } = useWishlist();
const user = useSupabaseUser();
const session = useSupabaseSession();

defineProps<{
  products: Array<any>;
}>();

const emit = defineEmits<{
  (e: 'deleted', id: number): void;
}>();

const currentUserId = computed(() => user.value?.sub || session.value?.user?.id || null);
const activeSlide = ref<Record<number, number>>({});
const openMenuId = ref<number | null>(null);

const isSaved = (id: number) => wishlist.value.some((item) => item.databaseId === id);

const getImages = (product: any): string[] => {
  if (Array.isArray(product.images) && product.images.length > 0) return product.images;
  if (product.image?.sourceUrl) return [product.image.sourceUrl];
  return ['/images/provinces/ha-noi-01.jpg'];
};

const getSlideIndex = (productId: number) => activeSlide.value[productId] || 0;

const setSlide = (e: Event, productId: number, idx: number) => {
  e.preventDefault();
  e.stopPropagation();
  activeSlide.value[productId] = idx;
};

const getPinAspectClass = (id: number) => {
  const ratios = ['aspect-[3/4]', 'aspect-[4/5]', 'aspect-square', '', 'aspect-[4/5]'];
  return ratios[Math.abs(id || 0) % ratios.length] || '';
};

const stepSlide = (e: Event, product: any, delta: number) => {
  e.preventDefault();
  e.stopPropagation();
  const total = getImages(product).length;
  if (total <= 1) return;
  const cur = getSlideIndex(product.databaseId);
  activeSlide.value[product.databaseId] = (cur + delta + total) % total;
};

const handleQuickSave = async (e: Event, product: any) => {
  e.preventDefault();
  e.stopPropagation();
  await toggleWishlist(product);
};

const toggleMenu = (e: Event, id: number) => {
  e.preventDefault();
  e.stopPropagation();
  openMenuId.value = openMenuId.value === id ? null : id;
};

const copyLink = async (e: Event, product: any) => {
  e.preventDefault();
  e.stopPropagation();
  openMenuId.value = null;
  const url = `${window.location.origin}${localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)}`;
  await navigator.clipboard.writeText(url);
  push.success('Đã sao chép liên kết bài ghim!');
};
</script>

<template>
  <article
    v-for="product in products"
    :key="product.databaseId"
    class="break-inside-avoid mb-4 relative group select-none">
    <NuxtLink
      :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
      class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53713a] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-950">
      <div
        :class="[
          'relative rounded-2xl overflow-hidden bg-[#f6f6f3] dark:bg-neutral-900 ring-1 ring-black/[0.05] dark:ring-white/[0.08]',
          getPinAspectClass(product.databaseId),
        ]">
        <img
          :alt="product.name"
          loading="lazy"
          :title="product.name"
          :src="getImages(product)[getSlideIndex(product.databaseId)]"
          :class="[
            'w-full block object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]',
            getPinAspectClass(product.databaseId) ? 'h-full' : 'h-auto',
            getEffectFilterClass(product.imageEffect),
          ]" />

        <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"></div>

        <button
          type="button"
          @click="handleQuickSave($event, product)"
          :aria-label="isSaved(product.databaseId) ? 'Bỏ lưu địa điểm' : 'Lưu địa điểm'"
          :class="[
            'absolute top-2.5 right-2.5 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-sm transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
            isSaved(product.databaseId)
              ? 'bg-[#262622] text-white opacity-100'
              : 'bg-[#e60023] hover:bg-[#cc001f] text-white opacity-0 group-hover:opacity-100 max-lg:opacity-95',
          ]">
          {{ isSaved(product.databaseId) ? 'Đã lưu' : 'Lưu' }}
        </button>

        <template v-if="getImages(product).length > 1">
          <button
            type="button"
            aria-label="Ảnh trước"
            @click="stepSlide($event, product, -1)"
            class="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-neutral-900 shadow flex items-center justify-center text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white">
            ‹
          </button>
          <button
            type="button"
            aria-label="Ảnh tiếp theo"
            @click="stepSlide($event, product, 1)"
            class="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-neutral-900 shadow flex items-center justify-center text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white">
            ›
          </button>
        </template>

        <span
          class="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-semibold backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none truncate max-w-[78%]">
          {{ product.province || product.location }}
        </span>
      </div>

      <div v-if="getImages(product).length > 1" class="flex items-center justify-center gap-1.5 mt-2">
        <button
          v-for="(_, idx) in getImages(product)"
          :key="idx"
          type="button"
          @click="setSlide($event, product.databaseId, idx)"
          :aria-label="`Ảnh ${idx + 1}`"
          :class="[
            'w-1.5 h-1.5 rounded-full transition-all',
            getSlideIndex(product.databaseId) === idx
              ? 'bg-neutral-800 dark:bg-white scale-125'
              : 'bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-500',
          ]" />
      </div>

      <div class="flex items-start justify-between gap-2 pt-2 px-0.5">
        <div class="min-w-0">
          <h3 class="text-[13px] font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2 leading-snug">
            {{ product.name }}
          </h3>
          <p class="text-[11px] text-[#62625b] dark:text-neutral-400 mt-0.5 truncate">
            {{ product.province || product.location }} · {{ product.author }}
          </p>
        </div>

        <button
          type="button"
          @click="toggleMenu($event, product.databaseId)"
          aria-label="Tuỳ chọn bài ghim"
          title="Tuỳ chọn"
          class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-neutral-600 dark:text-neutral-300 hover:bg-[#e5e5e0] dark:hover:bg-neutral-800 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53713a]">
          <span aria-hidden="true" class="text-base leading-none font-bold tracking-tighter">•••</span>
        </button>
      </div>
    </NuxtLink>

    <div
      v-if="openMenuId === product.databaseId"
      class="absolute right-1 bottom-9 z-30 w-44 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl p-1.5 text-xs font-semibold">
      <button
        type="button"
        @click="handleQuickSave($event, product); openMenuId = null"
        class="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between">
        <span>{{ isSaved(product.databaseId) ? 'Bỏ lưu địa điểm' : 'Lưu địa điểm' }}</span>
      </button>
      <NuxtLink
        :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
        @click="openMenuId = null"
        class="block px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800">
        Xem chi tiết
      </NuxtLink>
      <NuxtLink
        v-if="currentUserId && product.userId === currentUserId"
        :to="localePath(`/create?edit=${product.databaseId}`)"
        @click="openMenuId = null"
        class="block px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-amber-600 dark:text-amber-400">
        Chỉnh sửa bài & hiệu ứng
      </NuxtLink>
      <button
        type="button"
        @click="copyLink($event, product)"
        class="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800">
        Sao chép liên kết
      </button>
    </div>
  </article>
</template>
