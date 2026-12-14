<!--app/pages/product/[id].vue-->
<script setup lang="ts">
import { getEffectFilterClass } from '~/utils/imageEffects';
import { slugifyVi } from '~/data/vietnamRegions';

const { isOpenImageSliderModal } = useComponents();
const localePath = useLocalePath();
const route = useRoute();

const id = computed(() => route.params.id.toString());
const parts = id.value.split('-');
const sku = parts.pop();
const slug = parts.join('-');

const productResult = ref<any>({});
const activeImageIdx = ref(0);

onMounted(() => {
  $fetch('/api/product', {
    query: { slug, sku },
  }).then((data: any) => (productResult.value = data.product));
});

const product = computed(() => productResult.value);
const { wishlist, toggleWishlist } = useWishlist();
const user = useSupabaseUser();
const session = useSupabaseSession();

const currentUserId = computed(() => user.value?.sub || session.value?.user?.id || null);
const isSaved = computed(() => wishlist.value.some((item) => item.databaseId === product.value?.databaseId));

const images = computed(() => {
  if (Array.isArray(product.value?.images) && product.value.images.length > 0) return product.value.images;
  if (product.value?.image?.sourceUrl) return [product.value.image.sourceUrl];
  return [];
});

const handleToggleSave = async () => {
  if (!product.value?.databaseId) return;
  await toggleWishlist(product.value);
};
</script>

<template>
  <ProductSkeleton v-if="!product.name" />
  <div v-else class="justify-center flex flex-col lg:flex-row lg:mx-5 px-3">
    <ButtonBack />
    <div
      class="flex lg:p-5 lg:gap-6 flex-col lg:flex-row lg:border lg:border-neutral-200 lg:dark:border-neutral-800 lg:rounded-[32px] lg:shadow-[0_4px_24px_rgba(0,0,0,.08)] lg:mt-2.5 select-none max-w-5xl w-full bg-white dark:bg-neutral-900">
      <div class="relative flex-shrink-0">
        <div class="relative cursor-zoom-in rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-800" @click="isOpenImageSliderModal = true">
          <img
            :alt="product.name"
            class="w-full lg:w-[460px] xl:w-[500px] max-h-[560px] object-cover"
            :class="getEffectFilterClass(product.imageEffect)"
            :src="images[activeImageIdx] || product.image?.sourceUrl" />
          <span v-if="images.length > 1" class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-bold">
            {{ activeImageIdx + 1 }}/{{ images.length }}
          </span>
        </div>

        <div v-if="images.length > 1" class="flex gap-2 mt-3 overflow-x-auto">
          <button
            v-for="(img, idx) in images"
            :key="idx"
            type="button"
            @click="activeImageIdx = idx"
            :class="[
              'w-14 h-14 rounded-xl overflow-hidden border-2 transition flex-shrink-0',
              activeImageIdx === idx ? 'border-amber-500' : 'border-transparent opacity-70 hover:opacity-100',
            ]">
            <img :src="img" :class="['w-full h-full object-cover', getEffectFilterClass(product.imageEffect)]" />
          </button>
        </div>
      </div>

      <ImageSliderWithModal :product="product" v-model="isOpenImageSliderModal" />

      <div class="w-full flex flex-col justify-between pt-4 lg:pt-0">
        <div class="flex-col flex gap-4">
          <div class="pb-4 border-b border-neutral-200 dark:border-neutral-800">
            <div class="flex flex-wrap items-center gap-2 mb-3">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                {{ product.categoryLabel }}
              </span>
              <NuxtLink
                :to="localePath(`/regions/${slugifyVi(product.region || '')}`)"
                class="px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 transition">
                {{ product.region }}
              </NuxtLink>
            </div>
            <h1 class="text-2xl lg:text-3xl font-bold mb-2 leading-tight">{{ product.name }}</h1>
            <p class="text-sm text-neutral-500 dark:text-neutral-400 font-medium">
              📍 {{ product.province || product.location }} · Tác giả: {{ product.author }}
            </p>
          </div>

          <div>
            <div class="text-base mb-2 font-semibold">Thông tin khám phá</div>
            <div class="text-sm leading-7 text-neutral-700 dark:text-neutral-300">
              <p>{{ product.desc }}</p>
            </div>
          </div>

          <div class="flex flex-wrap gap-3 pt-2">
            <button
              @click="handleToggleSave"
              :class="[
                'flex-1 min-w-[160px] h-12 rounded-full font-bold text-white text-sm flex justify-center items-center gap-2 transition active:scale-95',
                isSaved ? 'bg-neutral-900 dark:bg-white dark:text-neutral-900' : 'bg-red-600 hover:bg-red-700',
              ]">
              <UIcon :name="isSaved ? 'i-iconamoon-heart-fill' : 'i-iconamoon-heart'" size="20" />
              <span>{{ isSaved ? 'Đã lưu' : 'Lưu địa điểm' }}</span>
            </button>
            <NuxtLink
              :to="localePath(`/provinces/${slugifyVi(product.province || product.location || '')}`)"
              class="h-12 px-5 rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 hover:dark:bg-neutral-700 font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-95">
              <UIcon name="i-iconamoon-location-pin-fill" size="18" />
              <span>Xem tỉnh {{ product.province || product.location }}</span>
            </NuxtLink>
          </div>
        </div>

        <div class="pt-6 mt-6 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Mã ghim: {{ product.sku }}</span>
          <div class="flex items-center gap-3">
            <NuxtLink
              v-if="currentUserId && product.userId === currentUserId"
              :to="localePath(`/create?edit=${product.databaseId}`)"
              class="font-bold text-amber-600 dark:text-amber-400 hover:underline">
              Chỉnh sửa bài →
            </NuxtLink>
            <NuxtLink :to="localePath('/lens')" class="font-semibold text-red-700 dark:text-red-400 hover:underline">
              Mở Bản đồ 6 vùng →
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="max-w-screen-2xl mx-auto px-3 lg:px-6 mt-8">
    <div class="text-lg lg:text-xl font-semibold mb-4">Địa điểm & trải nghiệm tương tự</div>
    <div class="columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4">
      <ProductCard :products="product.related?.nodes || []" />
    </div>
  </div>
</template>
