<!--app/pages/profile/[slug].vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { slugifyVi } from '~/data/vietnamRegions';

const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const { locale, t } = useI18n();

const slug = computed(() => route.params.slug?.toString() || 'vinalens-editorial');

const { data, pending } = await useFetch<any>('/api/products', {
  key: () => `profile-posts-${slug.value}`,
});

const allPosts = computed<any[]>(() => data.value?.products?.nodes || []);

const authorPosts = computed<any[]>(() => {
  const targetSlug = slug.value.toLowerCase();
  return allPosts.value.filter((post) => {
    const authorName = post.author || post.businessName || 'VINALENS Editorial';
    return slugifyVi(authorName) === targetSlug;
  });
});

const isEditorial = computed(() => slug.value.toLowerCase() === 'vinalens-editorial');

const displayName = computed(() => {
  if (authorPosts.value.length > 0) {
    return authorPosts.value[0].author || authorPosts.value[0].businessName || 'VINALENS Editorial';
  }
  return isEditorial.value ? 'VINALENS Editorial' : slug.value.replace(/-/g, ' ');
});

const displayHandle = computed(() => `@${slug.value.toLowerCase()}`);

const displayBio = computed(() => {
  if (isEditorial.value) return t('profile.editorial_bio');
  return t('profile.default_bio', { name: displayName.value });
});

const avatarLetter = computed(() => (displayName.value || 'V').slice(0, 1).toUpperCase());

const coveredProvincesCount = computed(() => {
  const set = new Set<string>();
  for (const p of authorPosts.value) {
    const prov = p.province || p.location;
    if (prov) set.add(prov);
  }
  return set.size;
});

const totalLikes = computed(() =>
  authorPosts.value.reduce((acc, p) => acc + Number(p.likes || 0), 0)
);

const activeCategory = ref<string>('all');
const categories = computed(() => {
  const counts = new Map<string, number>();
  for (const p of authorPosts.value) {
    const cat = p.categories?.nodes?.[0]?.name;
    if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
});

const filteredPosts = computed(() => {
  if (activeCategory.value === 'all') return authorPosts.value;
  return authorPosts.value.filter((p) => p.categories?.nodes?.[0]?.name === activeCategory.value);
});

const isFollowing = ref(false);
onMounted(() => {
  try {
    const raw = localStorage.getItem('vinalens-followed-profiles');
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) isFollowing.value = list.includes(slug.value);
    }
  } catch {}
});

const toggleFollow = () => {
  isFollowing.value = !isFollowing.value;
  try {
    const raw = localStorage.getItem('vinalens-followed-profiles');
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = isFollowing.value
      ? Array.from(new Set([...list, slug.value]))
      : list.filter((x) => x !== slug.value);
    localStorage.setItem('vinalens-followed-profiles', JSON.stringify(next));
  } catch {}
  push.success(isFollowing.value ? t('profile.followed_toast') : t('profile.unfollowed_toast'));
};

const shareProfile = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    push.success(t('profile.share_copied'));
  } catch {
    push.info(window.location.href);
  }
};

const goBack = () => {
  if (window.history.length > 1) router.back();
  else router.push(localePath('/'));
};

useHead(() => ({
  title: `${displayName.value} — VINALENS`,
}));
</script>

<template>
  <div class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-5 lg:px-8 pt-4 pb-16">
    <div class="max-w-7xl mx-auto">
      <!-- Top bar: Back & Share -->
      <div class="flex items-center justify-between gap-3 mb-4">
        <button
          type="button"
          @click="goBack"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
          <span>←</span>
          <span>{{ $t('profile.back') }}</span>
        </button>

        <button
          type="button"
          @click="shareProfile"
          :title="$t('profile.share')"
          class="w-10 h-10 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
          <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
        </button>
      </div>

      <!-- Pinterest-style centered profile header -->
      <header class="flex flex-col items-center text-center max-w-2xl mx-auto pt-2 pb-8 space-y-3">
        <div
          class="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#53713a] text-[#fbe454] flex items-center justify-center text-4xl sm:text-5xl font-black shadow-lg border-4 border-white dark:border-neutral-900 select-none">
          {{ avatarLetter }}
        </div>

        <div class="space-y-1">
          <div class="flex items-center justify-center gap-2">
            <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
              {{ displayName }}
            </h1>
            <span
              class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#54713d] text-[#fbe454] text-[11px] font-black"
              :title="$t('profile.verified_badge')">
              ✓
            </span>
          </div>
          <p class="text-xs sm:text-sm font-medium text-neutral-500 dark:text-neutral-400">
            {{ displayHandle }}
          </p>
        </div>

        <!-- Stats -->
        <p class="text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300">
          <span>{{ authorPosts.length }} {{ $t('profile.stats_created') }}</span>
          <span class="mx-1.5 text-neutral-400">·</span>
          <span>{{ coveredProvincesCount }} {{ $t('profile.stats_provinces') }}</span>
          <span class="mx-1.5 text-neutral-400">·</span>
          <span>{{ totalLikes.toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN') }} {{ $t('profile.stats_likes') }}</span>
        </p>

        <!-- Bio -->
        <p class="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl">
          {{ displayBio }}
        </p>

        <!-- Website -->
        <NuxtLink
          :to="localePath('/regions/vietnam')"
          class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-neutral-900 dark:text-white hover:text-[#54713d] dark:hover:text-[#fbe454] transition">
          <UIcon name="i-heroicons-globe-alt" class="w-4 h-4" />
          <span>vinalens.pages.dev</span>
        </NuxtLink>

        <!-- Action buttons (Follow + Explore Map) -->
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            @click="toggleFollow"
            :class="[
              'px-6 py-2.5 rounded-full text-sm font-bold transition active:scale-95 shadow-sm',
              isFollowing
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                : 'bg-[#54713d] hover:bg-[#435c30] text-white',
            ]">
            {{ isFollowing ? $t('profile.following') : $t('profile.follow') }}
          </button>

          <NuxtLink
            :to="localePath('/regions/vietnam')"
            class="px-5 py-2.5 rounded-full text-sm font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition">
            {{ $t('profile.explore_map') }}
          </NuxtLink>
        </div>
      </header>

      <!-- Single tab: Created ("Đã tạo") only -->
      <div class="border-b border-neutral-200 dark:border-neutral-800 mb-5">
        <div class="flex items-center justify-center gap-8">
          <div
            class="pb-3 border-b-2 border-neutral-900 dark:border-white text-sm font-extrabold text-neutral-900 dark:text-white tracking-tight">
            {{ $t('profile.tab_created') }}
            <span class="ml-1.5 text-xs font-bold text-neutral-500 dark:text-neutral-400">
              ({{ authorPosts.length }})
            </span>
          </div>
        </div>
      </div>

      <!-- Optional category filter chips for Created pins -->
      <div v-if="categories.length > 1" class="flex flex-wrap items-center justify-center gap-2 mb-6">
        <button
          type="button"
          @click="activeCategory = 'all'"
          :class="[
            'px-3.5 py-1.5 rounded-full text-xs font-bold transition',
            activeCategory === 'all'
              ? 'bg-[#54713d] text-white'
              : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
          ]">
          {{ $t('profile.filter_all') }} ({{ authorPosts.length }})
        </button>
        <button
          v-for="cat in categories"
          :key="cat.name"
          type="button"
          @click="activeCategory = cat.name"
          :class="[
            'px-3.5 py-1.5 rounded-full text-xs font-bold transition',
            activeCategory === cat.name
              ? 'bg-[#54713d] text-white'
              : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
          ]">
          {{ cat.name }} ({{ cat.count }})
        </button>
      </div>

      <!-- Loading state -->
      <div v-if="pending" class="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-3 sm:gap-4 space-y-4">
        <div
          v-for="n in 10"
          :key="n"
          class="break-inside-avoid rounded-2xl bg-neutral-200 dark:bg-neutral-800 animate-pulse"
          :style="{ height: `${180 + (n % 3) * 60}px` }" />
      </div>

      <!-- Empty state -->
      <div
        v-else-if="filteredPosts.length === 0"
        class="max-w-lg mx-auto py-16 text-center space-y-3 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-8">
        <p class="text-base font-bold text-neutral-900 dark:text-white">{{ $t('profile.empty_created') }}</p>
        <NuxtLink
          :to="localePath('/')"
          class="inline-block px-5 py-2.5 rounded-full bg-[#54713d] text-white text-xs font-bold">
          {{ $t('profile.back_home') }}
        </NuxtLink>
      </div>

      <!-- Masonry grid of created pins -->
      <div v-else class="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-3 sm:gap-4">
        <ProductCard :products="filteredPosts" />
      </div>
    </div>
  </div>
</template>
