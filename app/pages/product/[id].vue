<!--app/pages/product/[id].vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { getEffectFilterClass } from '~/utils/imageEffects';
import { findProvinceBySlug, slugifyVi } from '~/data/vietnamRegions';
import { useAccountRole } from '~/composables/useAccountRole';
import { localizeRegionName } from '~/utils/localeFormat';

const { isOpenImageSliderModal } = useComponents();
const localePath = useLocalePath();
const { locale, t } = useI18n();
const route = useRoute();
const router = useRouter();

const id = computed(() => route.params.id.toString());
const parts = id.value.split('-');
const sku = parts.pop();
const slug = parts.join('-');

const productResult = ref<any>({});
const activeImageIdx = ref(0);
const showVideo = ref(true);
const detailVideoRef = ref<HTMLVideoElement | null>(null);
const soundBlockedHint = ref(false);

const tryPlayWithSound = async () => {
  const el = detailVideoRef.value;
  if (!el) return;
  soundBlockedHint.value = false;
  el.muted = false;
  try {
    await el.play();
  } catch {
    // Một số trình duyệt chặn tự phát có tiếng khi mở trực tiếp tab mới → phát tạm không tiếng kèm nút bật tiếng 1 chạm
    el.muted = true;
    soundBlockedHint.value = true;
    el.play().catch(() => {});
  }
};

const unmuteDetailVideo = () => {
  const el = detailVideoRef.value;
  if (!el) return;
  el.muted = false;
  soundBlockedHint.value = false;
  el.play().catch(() => {});
};

const onDetailVolumeChange = () => {
  if (detailVideoRef.value && !detailVideoRef.value.muted) {
    soundBlockedHint.value = false;
  }
};

watch(
  () => [productResult.value?.videoUrl, showVideo.value],
  ([url, visible]) => {
    if (url && visible && import.meta.client) {
      nextTick(() => {
        tryPlayWithSound();
      });
    }
  }
);
const comments = ref<Array<{ author: string; text: string; time: string }>>([]);
const newComment = ref('');
const liked = ref(false);

onMounted(() => {
  $fetch('/api/product', {
    query: { slug, sku },
  }).then((data: any) => {
    productResult.value = data.product;
    if (data.product?.databaseId) {
      try {
        const raw = localStorage.getItem(`vinalens-notes-${data.product.databaseId}`);
        if (raw) comments.value = JSON.parse(raw);
      } catch {}
    }
  });
});

const product = computed(() => productResult.value);
const { wishlist, toggleWishlist } = useWishlist();
const { currentUser, userId: currentUserId, isAdmin, roleLabel } = useAccountRole();
const canManagePost = computed(() =>
  Boolean(isAdmin.value || (currentUserId.value && product.value?.userId === currentUserId.value))
);

const deleteCurrentPost = async () => {
  if (!product.value?.databaseId) return;
  if (!confirm(`Xoá vĩnh viễn bài đăng "${product.value.name}"?`)) return;
  try {
    await $fetch(`/api/posts/${product.value.databaseId}`, { method: 'DELETE' });
    push.success('Đã xoá bài đăng!');
    await router.push(localePath('/'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá bài đăng.');
  }
};

const removeComment = (idx: number) => {
  comments.value.splice(idx, 1);
  try {
    localStorage.setItem(`vinalens-notes-${product.value.databaseId}`, JSON.stringify(comments.value));
  } catch {}
};
const isSaved = computed(() => wishlist.value.some((item) => item.databaseId === product.value?.databaseId));

const images = computed(() => {
  if (Array.isArray(product.value?.images) && product.value.images.length > 0) return product.value.images;
  if (product.value?.image?.sourceUrl) return [product.value.image.sourceUrl];
  return [];
});

const provinceMeta = computed(() =>
  findProvinceBySlug(slugifyVi(product.value?.province || product.value?.location || ''))
);

const relatedAll = computed(() => product.value?.related?.nodes || []);
const sideRelated = computed(() => relatedAll.value.slice(0, 6));
const bottomRelated = computed(() => relatedAll.value.slice(6));

const handleToggleSave = async () => {
  if (!product.value?.databaseId) return;
  await toggleWishlist(product.value);
};

const copyShareLink = async () => {
  await navigator.clipboard.writeText(window.location.href);
  push.success(t('card.pin_link_copied'));
};

const addComment = () => {
  const txt = newComment.value.trim();
  if (!txt || !product.value?.databaseId) return;
  if (!currentUserId.value) {
    push.info(t('post.login_to_comment'));
    router.push(localePath('/login'));
    return;
  }
  const meta = (currentUser.value as any)?.user_metadata || {};
  const baseName = meta.display_name || (currentUser.value as any)?.email?.split('@')[0] || t('post.member_fallback');
  const authorName = `${baseName} (${roleLabel.value})`;
  comments.value.unshift({ author: authorName, text: txt, time: t('post.just_now') });
  try {
    localStorage.setItem(`vinalens-notes-${product.value.databaseId}`, JSON.stringify(comments.value));
  } catch {}
  newComment.value = '';
};

const goBack = () => {
  if (window.history.length > 1) router.back();
  else router.push(localePath('/'));
};
</script>

<template>
  <ProductSkeleton v-if="!product.name" />
  <div v-else class="max-w-[1460px] mx-auto px-3 lg:px-6 pt-2 pb-12 space-y-10">
    <!-- Bố cục chuẩn Pinterest: Card ghim lớn ở chính giữa/trái + Cột gợi ý ngay bên phải -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div class="xl:col-span-9">
        <div
          class="rounded-[28px] lg:rounded-[32px] bg-white dark:bg-neutral-900 border border-black/[0.06] dark:border-white/[0.08] shadow-[0_8px_30px_rgba(0,0,0,0.07)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <!-- Nửa trái: Ảnh gốc full khung, KHÔNG bị cắt -->
          <div class="lg:col-span-7 relative bg-[#f6f6f3] dark:bg-neutral-950 flex flex-col items-center justify-center p-3 lg:p-5 min-h-[360px] lg:min-h-[560px]">
            <button
              type="button"
              @click="goBack"
              :aria-label="$t('general.go_back')"
              :title="$t('general.go_back')"
              class="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-neutral-900 dark:bg-neutral-800/90 dark:text-white shadow-md flex items-center justify-center transition active:scale-95">
              <UIcon name="i-iconamoon-arrow-left-1-bold" size="20" />
            </button>

            <div class="relative w-full flex items-center justify-center group">
              <video
                v-if="product.videoUrl && showVideo"
                ref="detailVideoRef"
                :src="product.videoUrl"
                :poster="images[0] || product.image?.sourceUrl"
                controls
                autoplay
                loop
                playsinline
                @volumechange="onDetailVolumeChange"
                :class="[
                  'w-full h-auto max-h-[80vh] object-contain rounded-2xl shadow-sm bg-black',
                  getEffectFilterClass(product.imageEffect),
                ]" />
              <img
                v-else
                @click="isOpenImageSliderModal = true"
                :alt="product.name"
                :class="[
                  'w-full h-auto max-h-[80vh] object-contain rounded-2xl shadow-sm cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.01]',
                  getEffectFilterClass(product.imageEffect),
                ]"
                :src="images[activeImageIdx] || product.image?.sourceUrl" />

              <button
                v-if="product.videoUrl && showVideo && soundBlockedHint"
                type="button"
                @click.stop="unmuteDetailVideo"
                class="absolute top-4 right-4 z-20 px-3.5 py-2 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold shadow-lg flex items-center gap-1.5 transition active:scale-95">
                <span>🔊</span>
                <span>{{ locale === 'en' ? 'Tap for sound' : 'Bật âm thanh' }}</span>
              </button>

              <button
                v-if="!product.videoUrl || !showVideo"
                type="button"
                @click.stop="isOpenImageSliderModal = true"
                :aria-label="$t('post.fullscreen_aria')"
                :title="$t('post.fullscreen_aria')"
                class="absolute bottom-3 right-3 px-3 py-2 rounded-full bg-white/90 hover:bg-white text-neutral-900 shadow-md text-xs font-bold flex items-center gap-1.5 backdrop-blur-sm transition">
                <UIcon name="i-iconamoon-screen-full-duotone" size="16" />
                <span>{{ $t('general.expand') }}</span>
              </button>
            </div>

            <div v-if="(product.videoUrl && images.length > 0) || images.length > 1" class="flex gap-2 mt-3 overflow-x-auto max-w-full">
              <button
                v-if="product.videoUrl"
                type="button"
                @click="showVideo = true"
                :class="[
                  'px-3 h-14 rounded-xl border-2 transition flex-shrink-0 text-xs font-extrabold flex items-center gap-1.5 bg-neutral-900 text-white',
                  showVideo ? 'border-[#fbe454]' : 'border-transparent opacity-70 hover:opacity-100',
                ]">
                <span>▶</span><span>Video</span>
              </button>
              <button
                v-for="(img, idx) in images"
                :key="idx"
                type="button"
                @click="activeImageIdx = idx; showVideo = false"
                :class="[
                  'w-14 h-14 rounded-xl overflow-hidden border-2 transition flex-shrink-0',
                  (!product.videoUrl || !showVideo) && activeImageIdx === idx ? 'border-[#54713d]' : 'border-transparent opacity-70 hover:opacity-100',
                ]">
                <img :src="img" :class="['w-full h-full object-cover', getEffectFilterClass(product.imageEffect)]" />
              </button>
            </div>
          </div>

          <ImageSliderWithModal :product="product" v-model="isOpenImageSliderModal" />

          <!-- Nửa phải: Thanh công cụ Pinterest + Thông tin tỉnh + Bình luận -->
          <div class="lg:col-span-5 p-5 lg:p-7 flex flex-col justify-between gap-6">
            <div class="space-y-5">
              <!-- Thanh hành động trên cùng giống Pinterest -->
              <div class="flex items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="liked = !liked"
                    :aria-label="$t('post.like_aria')"
                    :class="[
                      'h-10 px-3 rounded-full flex items-center gap-1.5 text-sm font-bold transition active:scale-95',
                      liked
                        ? 'bg-[#54713d]/10 text-[#54713d] dark:bg-[#54713d]/25 dark:text-[#8fb573]'
                        : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
                    ]">
                    <UIcon :name="liked ? 'i-iconamoon-heart-fill' : 'i-iconamoon-heart'" size="20" />
                    <span class="tabular-nums text-xs">{{ (product.databaseId % 80) + 18 + (liked ? 1 : 0) }}</span>
                  </button>

                  <button
                    type="button"
                    @click="copyShareLink"
                    :aria-label="$t('general.share')"
                    :title="$t('general.share')"
                    class="w-10 h-10 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-200 transition">
                    <UIcon name="i-iconamoon-share-2-duotone" size="20" />
                  </button>

                  <NuxtLink
                    :to="localePath(`/provinces/${slugifyVi(product.province || product.location || '')}`)"
                    :title="$t('post.province_guide', { province: product.province || product.location || '' })"
                    class="w-10 h-10 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-200 transition">
                    <UIcon name="i-iconamoon-location-pin-duotone" size="20" />
                  </NuxtLink>
                </div>

                <button
                  type="button"
                  @click="handleToggleSave"
                  :class="[
                    'h-11 px-5 rounded-full font-bold text-white text-sm flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm',
                    isSaved ? 'bg-[#262622] dark:bg-white dark:text-neutral-900' : 'bg-[#54713d] hover:bg-[#435c30]',
                  ]">
                  <span>{{ isSaved ? $t('post.saved') : $t('post.save') }}</span>
                </button>
              </div>

              <!-- Tác giả / Doanh nghiệp & Nhãn -->
              <div class="flex flex-wrap items-center justify-between gap-2">
                <NuxtLink
                  v-if="product.businessSlug"
                  :to="localePath(`/business/${product.businessSlug}`)"
                  class="flex items-center gap-2.5 group">
                  <img
                    v-if="product.businessLogo"
                    :src="product.businessLogo"
                    :alt="product.businessName"
                    class="w-9 h-9 rounded-full object-cover border border-[#54713d]/30" />
                  <span
                    v-else
                    class="w-9 h-9 rounded-full bg-[#53713a] text-[#fbe454] font-bold text-sm flex items-center justify-center">
                    {{ (product.businessName || product.author || 'V').slice(0, 1).toUpperCase() }}
                  </span>
                  <div>
                    <div class="text-sm font-bold text-neutral-900 dark:text-white group-hover:text-[#54713d] dark:group-hover:text-[#fbe454] transition">
                      {{ product.businessName }} →
                    </div>
                    <div class="text-[11px] text-[#54713d] dark:text-[#fbe454] font-semibold">{{ $t('business.view_profile') }}</div>
                  </div>
                </NuxtLink>
                <NuxtLink
                  v-else
                  :to="localePath(`/profile/${slugifyVi(product.author || 'vinalens-editorial')}`)"
                  class="flex items-center gap-2.5 group">
                  <span class="w-9 h-9 rounded-full bg-[#53713a] text-[#fbe454] font-bold text-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                    {{ (product.author || 'V').slice(0, 1).toUpperCase() }}
                  </span>
                  <div>
                    <div class="text-sm font-bold text-neutral-900 dark:text-white group-hover:text-[#54713d] dark:group-hover:text-[#fbe454] transition">
                      {{ product.author || 'VINALENS Editorial' }} →
                    </div>
                    <div class="text-[11px] text-[#54713d] dark:text-[#fbe454] font-semibold">
                      {{ $t('profile.view_author_profile') }}
                    </div>
                  </div>
                </NuxtLink>

                <div class="flex flex-wrap items-center gap-1.5">
                  <NuxtLink
                    :to="localePath(`/provinces/${slugifyVi(product.province || product.location || '')}`)"
                    class="px-3 py-1 rounded-full text-xs font-bold bg-[#f5b301]/20 text-amber-800 dark:text-amber-300 hover:opacity-85 transition">
                    📍 {{ product.province || product.location }}
                  </NuxtLink>
                </div>
              </div>

              <!-- Tiêu đề & Mô tả -->
              <div>
                <h1 class="text-2xl font-black leading-snug text-neutral-900 dark:text-white mb-2">
                  {{ product.name }}
                </h1>
                <p class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {{ product.desc }}
                </p>
              </div>

              <!-- Nguồn & Bản quyền ảnh (nếu là ảnh có giấy phép mở) -->
              <div
                v-if="product.credit || product.license || product.sourceUrl"
                class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.05] dark:border-white/10 p-3.5 text-xs space-y-1">
                <div v-if="product.credit" class="text-neutral-700 dark:text-neutral-200">
                  <strong>{{ $t('post.credit_label') }}:</strong> {{ product.credit }}
                </div>
                <div v-if="product.license" class="text-neutral-600 dark:text-neutral-300">
                  <strong>{{ $t('post.license_label') }}:</strong> {{ product.license }}
                </div>
                <div v-if="product.sourceUrl">
                  <a
                    :href="product.sourceUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-bold text-[#54713d] dark:text-[#fbe454] hover:underline break-all">
                    {{ $t('post.source_label') }} ↗
                  </a>
                </div>
              </div>

              <!-- Thông tin nhanh của tỉnh -->
              <div
                v-if="provinceMeta"
                class="rounded-2xl bg-[#f6f6f3] dark:bg-neutral-800/70 p-4 space-y-2 border border-black/[0.04] dark:border-white/[0.05]">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="font-bold text-[#53713a] dark:text-[#a3c585]">{{ localizeRegionName(provinceMeta.region.name, locale) }}</span>
                  <NuxtLink
                    :to="localePath(`/provinces/${provinceMeta.province.slug}`)"
                    class="font-bold text-[#54713d] dark:text-[#8fb573] hover:underline">
                    {{ $t('post.province_guide', { province: provinceMeta.province.name }) }}
                  </NuxtLink>
                </div>
                <div class="text-xs text-neutral-600 dark:text-neutral-300">
                  <strong>{{ $t('post.best_time_label') }}:</strong> {{ provinceMeta.province.bestTime }}
                </div>
                <div class="flex flex-wrap gap-1.5 pt-1">
                  <NuxtLink
                    :to="localePath(`/?province=${encodeURIComponent(provinceMeta.province.name)}`)"
                    class="px-2.5 py-1 rounded-full bg-white dark:bg-neutral-900 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100">
                    {{ $t('post.view_all_province_photos', { province: provinceMeta.province.name }) }}
                  </NuxtLink>
                  <NuxtLink
                    :to="localePath('/lens')"
                    class="px-2.5 py-1 rounded-full bg-white dark:bg-neutral-900 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100">
                    {{ $t('post.open_lens') }}
                  </NuxtLink>
                </div>
              </div>
            </div>

            <div class="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-bold text-neutral-900 dark:text-white">
                  {{ $t('post.notes_count', { count: comments.length }) }}
                </span>
                <div v-if="canManagePost" class="flex items-center gap-2">
                  <NuxtLink
                    :to="localePath(`/create?edit=${product.databaseId}`)"
                    class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-xs font-extrabold hover:opacity-90">
                    ✎ {{ $t('post.edit_post') }}
                  </NuxtLink>
                  <button
                    type="button"
                    @click="deleteCurrentPost"
                    class="px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300 text-xs font-extrabold hover:opacity-90">
                    🗑 Xoá bài
                  </button>
                </div>
              </div>

              <div v-if="comments.length" class="space-y-2 max-h-36 overflow-y-auto pr-1">
                <div v-for="(c, i) in comments" :key="i" class="text-xs bg-neutral-50 dark:bg-neutral-800/60 rounded-xl px-3 py-2 flex items-start justify-between gap-2">
                  <div>
                    <span class="font-bold text-neutral-900 dark:text-white mr-1.5">{{ c.author }}</span>
                    <span class="text-neutral-700 dark:text-neutral-300">{{ c.text }}</span>
                  </div>
                  <button
                    v-if="isAdmin"
                    type="button"
                    @click="removeComment(i)"
                    title="Xoá bình luận"
                    class="text-[11px] font-bold text-red-500 hover:underline flex-shrink-0">
                    Xoá
                  </button>
                </div>
              </div>
              <p v-else class="text-xs text-neutral-500 dark:text-neutral-400">
                {{ $t('post.no_comments', { place: product.province || product.location }) }}
              </p>

              <form @submit.prevent="addComment" class="flex items-center gap-2">
                <input
                  v-model="newComment"
                  type="text"
                  :placeholder="$t('post.comment_placeholder')"
                  :aria-label="$t('post.comment_placeholder')"
                  class="flex-1 h-10 px-4 rounded-full bg-[#efefef] dark:bg-neutral-800 text-xs outline-none focus-visible:ring-2 focus-visible:ring-[#53713a]" />
                <button
                  type="submit"
                  class="h-10 px-4 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition active:scale-95">
                  {{ $t('general.send') }}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <aside class="xl:col-span-3 space-y-3">
        <h2 class="text-sm font-bold text-neutral-700 dark:text-neutral-300 px-1">{{ $t('post.discover_more') }}</h2>
        <div class="columns-2 xl:columns-2 gap-3">
          <ProductCard :products="sideRelated" />
        </div>
      </aside>
    </div>

    <section v-if="bottomRelated.length">
      <h2 class="text-lg font-bold mb-4 text-neutral-900 dark:text-white">{{ $t('post.similar') }}</h2>
      <div class="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-3 lg:gap-4">
        <ProductCard :products="bottomRelated" />
      </div>
    </section>
  </div>
</template>
