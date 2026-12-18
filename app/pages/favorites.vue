<!--app/pages/favorites.vue-->
<script setup>
import { localizeCategoryLabel } from '~/utils/localeFormat';

const { removeFromList, wishlist, loadWishlist } = useWishlist();
const { name } = useAppConfig().site;
const localePath = useLocalePath();
const { locale, t } = useI18n();

useHead(() => ({
  title: t('favorites.page_title'),
  meta: [{ name: 'description', content: t('favorites.page_desc', { name }) }],
}));

onMounted(() => {
  loadWishlist(true);
});
</script>

<template>
  <div class="max-w-screen-2xl m-auto px-3 sm:px-5 py-4">
    <TransitionGroup
      v-if="wishlist.length"
      name="shrink"
      tag="div"
      class="flex flex-wrap justify-center gap-2">
      <div
        v-for="product in wishlist"
        :key="product.databaseId"
        class="w-full sm:w-[290px] p-2 relative select-none">
        <div class="relative overflow-hidden pb-[125%] rounded-[32px]">
          <NuxtImg :alt="product.name" class="absolute w-full h-full object-cover bg-neutral-200 dark:bg-neutral-800" :src="product.image?.sourceUrl" loading="lazy" />
          <NuxtLink
            class="absolute inset-0 bg-gradient-to-t from-black/65 hover:from-black/75 flex items-end p-5"
            :to="localePath(`/product/${product.slug}-${(product.sku || `VL${product.databaseId}`).split('-')[0]}`)">
            <div class="grid gap-1 text-white">
              <span class="text-xs font-semibold uppercase tracking-wider text-amber-300">{{ localizeCategoryLabel(product.category || product.categoryLabel, locale) }}</span>
              <div class="font-bold leading-snug">{{ product.name }}</div>
              <div class="text-sm font-medium text-white/80">{{ product.allPaStyle?.nodes?.[0]?.name }}</div>
            </div>
          </NuxtLink>
        </div>
        <button class="absolute top-4 right-4 group" :title="$t('favorites.unsave_title')" @click="removeFromList(product.databaseId)">
          <div class="w-11 h-11 rounded-full flex justify-center items-center bg-[#54713d]/90 shadow-md">
            <UIcon name="i-iconamoon-heart-fill" size="24" class="text-white group-hover:scale-110 transition pulse-heart" />
          </div>
        </button>
      </div>
    </TransitionGroup>
    <div
      v-else
      class="w-full flex flex-col items-center px-5 min-h-[calc(100vh-152px)] justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-neutral-100 via-white to-white dark:from-neutral-900 dark:via-black dark:to-black rounded-xl">
      <div
        class="bg-[#54713d]/15 dark:bg-[#54713d]/30 rounded-full p-6 flex items-center shadow-2xl shadow-[#54713d]/20 justify-center">
        <UIcon name="i-iconamoon-heart-fill" class="w-20 h-20 text-[#54713d] dark:text-[#8fb573] pulse-heart" />
      </div>
      <div class="font-extrabold text-3xl my-6">{{ $t('favorites.nothing_to_show_yet') }}</div>
      <div class="text-sm text-center mb-5 max-w-md">
        {{ $t('favorites.wishlist_lives_here') }}
      </div>
    </div>
  </div>
</template>

<style lang="postcss">
.shrink-move,
.shrink-enter-active,
.shrink-leave-active {
  transition: all 0.5s cubic-bezier(0.55, 0, 0.1, 1);
}
.shrink-enter-from,
.shrink-leave-to {
  opacity: 0;
  transform: scale(0.75) translateY(25%);
}
.shrink-leave-active {
  position: absolute;
}

@keyframes animateHeart {
  0% {
    transform: scale(0.9);
  }
  5% {
    transform: scale(1.1);
  }
  10% {
    transform: scale(0.9);
  }
  15% {
    transform: scale(1.2);
  }
  50% {
    transform: scale(0.9);
  }
  100% {
    transform: scale(0.9);
  }
}

.pulse-heart {
  animation: animateHeart 1.2s infinite;
}
</style>
