<!--app/pages/manage-posts.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { getEffectFilterClass } from '~/utils/imageEffects';
import { useAccountRole } from '~/composables/useAccountRole';
import { POST_CATEGORIES } from '~~/shared/constants/categories';

const { locale, t } = useI18n();
useHead(() => ({ title: t('manage_posts.title') }));

const supabase = useSupabaseClient<any>();
const user = useSupabaseUser();
const session = useSupabaseSession();
const localePath = useLocalePath();
const { canPublish, isAdmin, refreshRoleAndAdmin } = useAccountRole();

const userId = computed(() => (user.value as any)?.id || (user.value as any)?.sub || session.value?.user?.id || null);
const posts = ref<any[]>([]);
const loading = ref(true);

const getCatLabel = (key: string) => {
  const found = POST_CATEGORIES.find((c) => c.key === key);
  if (!found) return key;
  return locale.value === 'en' ? found.labelEn : found.label;
};

const loadPosts = async () => {
  loading.value = true;
  try {
    await refreshRoleAndAdmin(true);
    if (!userId.value || !canPublish.value) {
      posts.value = [];
      return;
    }

    const q = isAdmin.value
      ? supabase.from('posts').select('*').order('id', { ascending: false })
      : supabase.from('posts').select('*').eq('user_id', userId.value).order('id', { ascending: false });

    const { data, error } = await q;
    if (error) {
      push.error(error.message || 'Không thể tải danh sách bài đăng.');
      return;
    }
    posts.value = data || [];
  } finally {
    loading.value = false;
  }
};

onMounted(loadPosts);

const togglePublish = async (post: any) => {
  const nextVal = post.is_published === false;
  try {
    await $fetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      body: { is_published: nextVal },
    });
    post.is_published = nextVal;
    push.success(nextVal ? t('manage_posts.shown_toast') : t('manage_posts.hidden_toast'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.statusMessage || 'Không thể đổi trạng thái hiển thị bài.');
  }
};

const removePost = async (post: any) => {
  try {
    await $fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    posts.value = posts.value.filter((p) => p.id !== post.id);
    push.success(t('manage_posts.deleted_toast'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.statusMessage || 'Không thể xoá bài đăng.');
  }
};
</script>

<template>
  <div class="max-w-5xl mx-auto px-3 sm:px-6 py-5 space-y-6">
    <div
      v-if="!loading && !canPublish"
      class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-8 text-center max-w-xl mx-auto space-y-4">
      <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        {{ $t('manage_posts.restricted_badge') }}
      </span>
      <h1 class="text-2xl font-black text-neutral-900 dark:text-white">{{ $t('manage_posts.restricted_title') }}</h1>
      <p class="text-sm text-neutral-600 dark:text-neutral-400">{{ $t('manage_posts.restricted_desc') }}</p>
      <NuxtLink
        :to="localePath('/')"
        class="inline-block px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
        ← {{ $t('general.go_back') }}
      </NuxtLink>
    </div>

    <div
      v-else
      class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 sm:p-8 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-black text-neutral-900 dark:text-white">{{ $t('manage_posts.title') }}</h1>
          <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            {{ $t('manage_posts.subtitle') }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <NuxtLink
            :to="localePath('/settings')"
            class="px-4 py-2 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:opacity-85 transition">
            {{ $t('general.go_back') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath('/create')"
            class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
            + {{ $t('manage_posts.create_new') }}
          </NuxtLink>
        </div>
      </div>

      <div v-if="loading" class="text-sm text-neutral-500 py-10 text-center">
        {{ $t('general.loading') }}
      </div>

      <div
        v-else-if="!posts.length"
        class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center space-y-3">
        <div class="text-base font-bold text-neutral-900 dark:text-white">{{ $t('manage_posts.empty_title') }}</div>
        <p class="text-xs text-neutral-500 dark:text-neutral-400">{{ $t('manage_posts.empty_desc') }}</p>
        <NuxtLink
          :to="localePath('/create')"
          class="inline-block px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
          + {{ $t('manage_posts.create_new') }}
        </NuxtLink>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article
          v-for="post in posts"
          :key="post.id"
          class="flex gap-3.5 p-3.5 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10">
          <img
            :src="(Array.isArray(post.images) && post.images[0]) || post.image_url"
            :alt="post.title"
            :class="['w-24 h-28 rounded-xl object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-700', getEffectFilterClass(post.image_effect)]" />

          <div class="flex-1 min-w-0 flex flex-col justify-between gap-2">
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
                    post.is_published !== false
                      ? 'bg-[#54713d]/15 text-[#54713d] dark:bg-[#54713d]/35 dark:text-[#fbe454]'
                      : 'bg-neutral-300/60 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300',
                  ]">
                  {{ post.is_published !== false ? $t('manage_posts.status_visible') : $t('manage_posts.status_hidden') }}
                </span>
                <span class="text-[11px] font-semibold text-neutral-500 truncate">
                  {{ getCatLabel(post.category) }}
                </span>
              </div>

              <NuxtLink
                :to="localePath(`/product/${post.slug}-VL${post.id}`)"
                class="block text-sm font-extrabold text-neutral-900 dark:text-white line-clamp-2 hover:text-[#54713d] dark:hover:text-[#fbe454]">
                {{ post.title }}
              </NuxtLink>
              <div class="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {{ post.province || post.location }} · {{ post.region }}
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 pt-1">
              <NuxtLink
                :to="localePath(`/create?edit=${post.id}`)"
                class="px-3 py-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                {{ $t('manage_posts.edit') }}
              </NuxtLink>
              <button
                type="button"
                @click="togglePublish(post)"
                class="px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold">
                {{ post.is_published !== false ? $t('manage_posts.hide') : $t('manage_posts.show') }}
              </button>
              <button
                type="button"
                @click="removePost(post)"
                class="px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-bold">
                {{ $t('manage_posts.delete') }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
