<!--app/components/ProductCard.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import {
  getEffectFilterClass,
  getFrameAspectClass,
  getFrameMediaStyle,
  parsePostFrameConfig,
} from '~/utils/imageEffects';
import { slugifyVi } from '~/data/vietnamRegions';

const localePath = useLocalePath();
const { t } = useI18n();
const { wishlist, toggleWishlist } = useWishlist();
const { isAdmin, userId: currentUserId } = useAccountRole();

const props = defineProps<{
  products: Array<any>;
}>();

const emit = defineEmits<{
  (e: 'deleted', id: number): void;
}>();

const activeSlide = ref<Record<number, number>>({});
const openMenuId = ref<number | null>(null);
const deletedIds = ref<number[]>([]);

const visibleProducts = computed(() =>
  (props.products || []).filter((p) => !deletedIds.value.includes(Number(p.databaseId)))
);

const canEditOrDelete = (product: any) =>
  Boolean(isAdmin.value || (currentUserId.value && product.userId === currentUserId.value));

const handleQuickDelete = async (e: Event, product: any) => {
  e.preventDefault();
  e.stopPropagation();
  openMenuId.value = null;
  if (!confirm(`Xoá bài đăng "${product.name}"?`)) return;
  try {
    await $fetch(`/api/posts/${product.databaseId}`, { method: 'DELETE' });
    deletedIds.value = [...deletedIds.value, Number(product.databaseId)];
    emit('deleted', Number(product.databaseId));
    push.success('Đã xoá bài đăng!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá bài đăng.');
  }
};

const isSaved = (id: number) => wishlist.value.some((item) => item.databaseId === id);

const isNinhBinhSme = (product: any) => {
  if (!product?.businessId) return false;
  const prov = `${product.businessProvince || ''} ${product.province || ''} ${product.location || ''}`.toLowerCase();
  return prov.includes('ninh bình') || prov.includes('ninh binh') || Boolean(product.businessSlug);
};

const getImages = (product: any): string[] => {
  if (Array.isArray(product.images) && product.images.length > 0) return product.images.filter(Boolean);
  if (product.image?.sourceUrl) return [product.image.sourceUrl];
  if (product.videoUrl) return [];
  return ['/images/atlas/ha-noi-01.jpg'];
};

const getCardMediaClasses = (rawEffect?: string | null) => {
  const cfg = parsePostFrameConfig(rawEffect);
  if (cfg.ratio === 'auto') {
    return 'w-full h-auto block vl-photo-zoom';
  }
  if (cfg.fit === 'contain') {
    return 'w-full h-full object-contain bg-neutral-950 block transition-transform duration-500';
  }
  return 'w-full h-full object-cover block vl-photo-zoom';
};

const getSlideIndex = (productId: number) => activeSlide.value[productId] || 0;

const setSlide = (e: Event, productId: number, idx: number) => {
  e.preventDefault();
  e.stopPropagation();
  activeSlide.value[productId] = idx;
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
  push.success(t('card.pin_link_copied'));
};

const playCardVideo = (e: Event) => {
  const el = e.currentTarget as HTMLElement | null;
  const vid = el?.querySelector('video') as HTMLVideoElement | null;
  if (vid) vid.play().catch(() => {});
};

const pauseCardVideo = (e: Event) => {
  const el = e.currentTarget as HTMLElement | null;
  const vid = el?.querySelector('video') as HTMLVideoElement | null;
  if (vid) vid.pause();
};
</script>

<template>
  <article
    v-for="product in visibleProducts"
    :key="product.databaseId"
    class="break-inside-avoid mb-6 sm:mb-7 relative group select-none">
    <NuxtLink
      :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
      class="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0d0e0c]">
      <!-- Khung ảnh chuẩn Studio / Agency (0px sharp print frame, không phủ màn đen làm đục ảnh) -->
      <div
        @mouseenter="playCardVideo"
        @mouseleave="pauseCardVideo"
        :class="[
          'relative rounded-none overflow-hidden bg-[#ecebe4] dark:bg-[#161815]',
          getFrameAspectClass(product.imageEffect),
        ]">
        <video
          v-if="product.videoUrl"
          :src="product.videoUrl"
          :poster="getImages(product)[0] || undefined"
          muted
          loop
          playsinline
          preload="metadata"
          :style="getFrameMediaStyle(product.imageEffect)"
          :class="[
            getCardMediaClasses(product.imageEffect),
            getEffectFilterClass(product.imageEffect),
          ]" />
        <img
          v-else
          :alt="product.name"
          loading="lazy"
          :title="product.name"
          :src="getImages(product)[getSlideIndex(product.databaseId)]"
          :style="getFrameMediaStyle(product.imageEffect)"
          :class="[
            getCardMediaClasses(product.imageEffect),
            getEffectFilterClass(product.imageEffect),
          ]" />

        <span
          v-if="product.videoUrl"
          class="absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/75 text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 pointer-events-none z-10">
          <span>▶</span><span>{{ $t('card.video_badge') }}</span>
        </span>

        <!-- Tem tròn đối tác SME Ninh Bình (như con dấu curator trên bản in ảnh góc vuông) -->
        <span
          v-if="isNinhBinhSme(product)"
          :title="`${product.businessName || 'Đối tác SME Ninh Bình'} · VINALENS Ninh Bình`"
          class="absolute top-2.5 right-2.5 z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.32)] ring-1 ring-white/40 pointer-events-none transition-transform duration-300 group-hover:scale-105">
          <img
            src="/images/ninh-binh-sme-sticker.png"
            :alt="product.businessName || 'VINALENS Ninh Bình'"
            class="w-full h-full object-cover block" />
        </span>

        <button
          type="button"
          @click="handleQuickSave($event, product)"
          :aria-label="isSaved(product.databaseId) ? $t('card.unsave_place') : $t('card.save_place')"
          :class="[
            'absolute z-10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
            isNinhBinhSme(product) ? 'bottom-2.5 right-2.5' : 'top-2.5 right-2.5',
            isSaved(product.databaseId)
              ? 'bg-[#181916] text-white opacity-100'
              : 'bg-[#181916]/85 hover:bg-[#4e6b38] text-white opacity-0 group-hover:opacity-100 max-lg:opacity-95',
          ]">
          {{ isSaved(product.databaseId) ? $t('card.saved') : $t('card.save') }}
        </button>

        <template v-if="getImages(product).length > 1">
          <button
            type="button"
            :aria-label="$t('card.prev_photo')"
            @click="stepSlide($event, product, -1)"
            class="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-black/65 hover:bg-black text-white flex items-center justify-center text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">
            ‹
          </button>
          <button
            type="button"
            :aria-label="$t('card.next_photo')"
            @click="stepSlide($event, product, 1)"
            class="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-black/65 hover:bg-black text-white flex items-center justify-center text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">
            ›
          </button>
        </template>
      </div>

      <div v-if="getImages(product).length > 1" class="flex items-center gap-1 mt-2">
        <button
          v-for="(_, idx) in getImages(product)"
          :key="idx"
          type="button"
          @click="setSlide($event, product.databaseId, idx)"
          :aria-label="$t('card.photo_num', { num: idx + 1 })"
          :class="[
            'h-[2px] transition-all',
            getSlideIndex(product.databaseId) === idx
              ? 'w-5 bg-[#181916] dark:bg-white'
              : 'w-2.5 bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-500',
          ]" />
      </div>

      <!-- Caption editorial đặt hoàn toàn bên ngoài ảnh kèm đường kẻ mảnh -->
      <div class="flex items-start justify-between gap-2 pt-2.5">
        <div class="min-w-0">
          <h3 class="text-[13.5px] sm:text-[14px] font-semibold tracking-[-0.01em] text-[#181916] dark:text-[#f4f4ef] group-hover:text-[#4e6b38] dark:group-hover:text-[#fbe454] transition-colors line-clamp-1 leading-snug">
            {{ product.name }}
          </h3>
          <div class="flex items-center gap-1.5 mt-1 min-w-0">
            <NuxtLink
              v-if="product.businessSlug"
              :to="localePath(`/business/${product.businessSlug}`)"
              @click.stop
              class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#4e6b38] dark:text-[#fbe454] hover:underline truncate">
              <span class="truncate">{{ product.businessName }}</span>
              <span aria-hidden="true">↗</span>
            </NuxtLink>
            <p v-else class="text-[11.5px] font-medium uppercase tracking-wider text-[#6e7066] dark:text-[#9a9d93] truncate">
              {{ product.province || product.location }}
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="toggleMenu($event, product.databaseId)"
          :aria-label="$t('card.options_aria')"
          :title="$t('card.options_title')"
          class="w-7 h-7 flex items-center justify-center flex-shrink-0 text-[#6e7066] dark:text-neutral-400 hover:text-[#181916] dark:hover:text-white transition-colors focus-visible:outline-none">
          <span aria-hidden="true" class="text-sm leading-none font-bold tracking-tighter">•••</span>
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
        <span>{{ isSaved(product.databaseId) ? $t('card.unsave_place') : $t('card.save_place') }}</span>
      </button>
      <NuxtLink
        :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
        @click="openMenuId = null"
        class="block px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800">
        {{ $t('general.view_detail') }}
      </NuxtLink>
      <NuxtLink
        :to="localePath(product.businessSlug ? `/business/${product.businessSlug}` : `/profile/${slugifyVi(product.author || 'vinalens-editorial')}`)"
        @click="openMenuId = null"
        class="block px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[#54713d] dark:text-[#fbe454]">
        {{ product.businessSlug ? $t('business.view_profile') : $t('profile.view_author_profile') }} →
      </NuxtLink>
      <NuxtLink
        v-if="canEditOrDelete(product)"
        :to="localePath(`/create?edit=${product.databaseId}`)"
        @click="openMenuId = null"
        class="block px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-amber-600 dark:text-amber-400">
        ✎ {{ $t('card.edit_post_effect') }}
      </NuxtLink>
      <button
        v-if="canEditOrDelete(product)"
        type="button"
        @click="handleQuickDelete($event, product)"
        class="w-full text-left px-3 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 font-bold">
        🗑 Xoá bài đăng
      </button>
      <button
        type="button"
        @click="copyLink($event, product)"
        class="w-full text-left px-3 py-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800">
        {{ $t('general.copy_link') }}
      </button>
    </div>
  </article>
</template>
