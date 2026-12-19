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
    class="break-inside-avoid mb-4.5 sm:mb-5.5 relative group select-none vl-card-lift">
    <!-- Sticker tròn Ninh Bình 3D ghim hẳn ra góc ngoài trên phải, không đè nút Lưu bên trong ảnh -->
    <NuxtLink
      v-if="isNinhBinhSme(product)"
      :to="localePath('/lens?view=ninh-binh-3d')"
      @click.stop
      :title="`${product.businessName || 'Đối tác SME Ninh Bình'} · Mở bản đồ Ninh Bình 3D`"
      :aria-label="'Mở bản đồ Ninh Bình 3D'"
      class="absolute -top-2 -right-1.5 sm:-top-3 sm:-right-3 z-30 w-7 h-7 sm:w-9 sm:h-9 rounded-full overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.45)] ring-2 ring-[#fbfaf7] dark:ring-[#10120f] hover:ring-[#fbe454] cursor-pointer transition-transform duration-200 hover:scale-110 active:scale-95">
      <img
        src="/images/ninh-binh-sme-sticker.png"
        :alt="product.businessName || 'VINALENS Ninh Bình'"
        class="w-full h-full object-cover block" />
    </NuxtLink>

    <NuxtLink
      :to="localePath(`/product/${product.slug}-${product.sku.split('-')[0]}`)"
      class="block rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#10120f]">
      <div
        @mouseenter="playCardVideo"
        @mouseleave="pauseCardVideo"
        :class="[
          'relative min-h-[160px] rounded-[18px] overflow-hidden bg-[#f1f0ea] dark:bg-[#191c18] ring-1 ring-[#181916]/[0.07] dark:ring-white/[0.08] shadow-[0_2px_10px_rgba(24,25,22,0.04)] group-hover:shadow-[0_14px_32px_-12px_rgba(24,25,22,0.16)] transition-shadow duration-200',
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
          class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-extrabold tracking-wide flex items-center gap-1 pointer-events-none z-10">
          <span>▶</span><span>{{ $t('card.video_badge') }}</span>
        </span>

        <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"></div>

        <button
          type="button"
          @click="handleQuickSave($event, product)"
          :aria-label="isSaved(product.databaseId) ? $t('card.unsave_place') : $t('card.save_place')"
          :class="[
            'absolute top-2 sm:top-2.5 z-20 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold shadow-sm transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
            isNinhBinhSme(product) ? 'right-8 sm:right-9' : 'right-2 sm:right-2.5',
            isSaved(product.databaseId)
              ? 'bg-[#262622] text-white opacity-100'
              : 'bg-[#54713d] hover:bg-[#435c30] text-white opacity-0 group-hover:opacity-100 max-lg:opacity-95',
          ]">
          {{ isSaved(product.databaseId) ? $t('card.saved') : $t('card.save') }}
        </button>

        <template v-if="getImages(product).length > 1">
          <button
            type="button"
            :aria-label="$t('card.prev_photo')"
            @click="stepSlide($event, product, -1)"
            class="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-neutral-900 shadow flex items-center justify-center text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white">
            ‹
          </button>
          <button
            type="button"
            :aria-label="$t('card.next_photo')"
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
          :aria-label="$t('card.photo_num', { num: idx + 1 })"
          :class="[
            'w-1.5 h-1.5 rounded-full transition-all',
            getSlideIndex(product.databaseId) === idx
              ? 'bg-neutral-800 dark:bg-white scale-125'
              : 'bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-500',
          ]" />
      </div>

      <div class="flex items-start justify-between gap-2 pt-2.5 px-0.5">
        <div class="min-w-0">
          <h3 class="text-[13.5px] sm:text-[14px] font-semibold tracking-[-0.01em] text-[#181916] dark:text-[#f4f4ef] group-hover:text-[#3f582d] dark:group-hover:text-[#fbe454] transition-colors line-clamp-1 leading-snug">
            {{ product.name }}
          </h3>
          <div class="flex items-center gap-1.5 mt-0.5 min-w-0">
            <NuxtLink
              v-if="product.businessSlug"
              :to="localePath(`/business/${product.businessSlug}`)"
              @click.stop
              class="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#4e6b38] dark:text-[#fbe454] hover:underline truncate">
              <img
                v-if="product.businessLogo"
                :src="product.businessLogo"
                :alt="product.businessName"
                class="w-4 h-4 rounded-full object-cover flex-shrink-0 ring-1 ring-black/10 dark:ring-white/15" />
              <span class="truncate">{{ product.businessName }}</span>
            </NuxtLink>
            <p v-else class="text-xs text-[#5e6057] dark:text-[#a3a69c] truncate">
              {{ product.province || product.location }}
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="toggleMenu($event, product.databaseId)"
          :aria-label="$t('card.options_aria')"
          :title="$t('card.options_title')"
          class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[#5e6057] dark:text-neutral-400 hover:bg-[#ecebe4] dark:hover:bg-white/10 hover:text-[#181916] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e6b38]">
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
