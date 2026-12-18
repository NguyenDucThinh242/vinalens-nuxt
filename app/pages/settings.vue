<!--app/pages/settings.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { getEffectFilterClass } from '~/utils/imageEffects';
import { useAccountRole } from '~/composables/useAccountRole';

const { locale, setLocale, t } = useI18n();
const router = useRouter();
const route = useRoute();
const switchLocalePath = useSwitchLocalePath();

useHead(() => ({ title: t('settings.page_title') }));

const supabase = useSupabaseClient<any>();
const user = useSupabaseUser();
const session = useSupabaseSession();
const localePath = useLocalePath();
const colorMode = useColorMode();
const { wishlist } = useWishlist();
const { canPublish, isAdmin, roleLabel, refreshRoleAndAdmin } = useAccountRole();
const adminConsoleOpen = useState<boolean>('vinalens_admin_console_open', () => false);

const initialStudioTab = computed(() => {
  const q = route.query.tab?.toString();
  if (q === 'posts' || q === 'offerings' || q === 'about' || q === 'reviews' || q === 'insights') {
    return q;
  }
  return 'insights';
});
const initialStudioSlug = computed(() => route.query.slug?.toString() || '');

const switchLanguage = async (targetCode: 'vi' | 'en') => {
  if (locale.value === targetCode) return;
  const targetPath = switchLocalePath(targetCode);
  await setLocale(targetCode);
  if (targetPath) {
    await router.push({ path: targetPath, query: route.query, hash: route.hash });
  }
};

const userId = computed(() => (user.value as any)?.id || user.value?.sub || session.value?.user?.id || null);
const userEmail = computed(() => (user.value as any)?.email || session.value?.user?.email || '');

const displayName = ref('');
const saving = ref(false);
const avatarUrl = ref('');
const myPosts = ref<any[]>([]);
const roleLoaded = ref(false);

const changeAvatar = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || !userId.value) return;
  try {
    const path = `${userId.value}/avatar-${Date.now()}`;
    const { error: upErr } = await supabase.storage.from('post-images').upload(path, file);
    if (upErr) throw upErr;
    const url = supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl;
    const { error } = await supabase.from('profiles').upsert({ id: userId.value, avatar_url: url });
    if (error) throw error;
    avatarUrl.value = url;
    push.success(t('settings.avatar_updated'));
  } catch (err: any) {
    push.error(err?.message || t('settings.avatar_error'));
  }
  input.value = '';
};

const loadData = async () => {
  if (!userId.value) return;
  await refreshRoleAndAdmin(true);
  roleLoaded.value = true;

  // Với Admin: chỉ hiển thị bài biên tập của Admin (business_id IS NULL) để tách khỏi bài của SMEs
  let postsQuery = supabase.from('posts').select('*').order('created_at', { ascending: false });
  if (isAdmin.value) {
    postsQuery = postsQuery.is('business_id', null);
  } else {
    postsQuery = postsQuery.eq('user_id', userId.value);
  }

  const [{ data: profile }, { data: posts }] = await Promise.all([
    supabase.from('profiles').select('display_name, avatar_url').eq('id', userId.value).maybeSingle(),
    postsQuery,
  ]);
  displayName.value = profile?.display_name || userEmail.value.split('@')[0] || '';
  avatarUrl.value = profile?.avatar_url || '';
  myPosts.value = posts || [];
};

onMounted(loadData);

const updateProfile = async () => {
  if (!userId.value) return;
  saving.value = true;
  try {
    const { error } = await supabase.from('profiles').upsert({
      id: userId.value,
      display_name: displayName.value.trim(),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    push.success(t('settings.profile_updated'));
  } catch (err: any) {
    push.error(err?.message || t('settings.profile_error'));
  } finally {
    saving.value = false;
  }
};

const deletePost = async (id: number) => {
  try {
    await $fetch(`/api/posts/${id}`, { method: 'DELETE' });
    myPosts.value = myPosts.value.filter((p) => p.id !== id);
    push.success(t('settings.pin_deleted'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.statusMessage || t('settings.delete_error'));
  }
};

const handleSignOut = async () => {
  await supabase.auth.signOut();
  push.info(t('settings.signed_out_toast'));
  await navigateTo(localePath('/'));
};
</script>

<template>
  <div :class="['mx-auto p-4 lg:p-6 space-y-6', canPublish && !isAdmin ? 'max-w-6xl' : 'max-w-4xl']">
    <!-- =========================================================================
         CHẾ ĐỘ 1: TÀI KHOẢN DOANH NGHIỆP (SME) -> TRUNG TÂM QUẢN LÝ FANPAGE MXH
         ========================================================================= -->
    <template v-if="roleLoaded && canPublish && !isAdmin">
      <!-- Thanh tiện ích tài khoản SME gọn ở trên -->
      <div class="rounded-[24px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-[#54713d] text-white">
            Trình quản lý Trang Doanh nghiệp (SME Studio)
          </span>
          <span class="text-xs font-semibold text-neutral-500 dark:text-neutral-400">{{ userEmail }}</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink
            :to="localePath('/favorites')"
            class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:opacity-85 transition">
            ❤️ Đã lưu ({{ wishlist.length }})
          </NuxtLink>
          <div class="inline-flex items-center p-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800">
            <button
              type="button"
              @click="switchLanguage('vi')"
              :class="[
                'px-2.5 py-1 rounded-full text-[11px] font-extrabold transition',
                locale === 'vi' ? 'bg-[#54713d] text-white' : 'text-neutral-600 dark:text-neutral-300',
              ]">
              VI
            </button>
            <button
              type="button"
              @click="switchLanguage('en')"
              :class="[
                'px-2.5 py-1 rounded-full text-[11px] font-extrabold transition',
                locale === 'en' ? 'bg-[#54713d] text-white' : 'text-neutral-600 dark:text-neutral-300',
              ]">
              EN
            </button>
          </div>
          <button
            type="button"
            @click="colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'"
            class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:opacity-85 transition">
            {{ colorMode.value === 'dark' ? $t('settings.light_mode_btn') : $t('settings.dark_mode_btn') }}
          </button>
          <button
            type="button"
            @click="handleSignOut"
            class="px-3.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold text-xs transition">
            {{ $t('settings.sign_out') }}
          </button>
        </div>
      </div>

      <!-- Bảng điều khiển Fanpage đầy đủ cho SME -->
      <SmePageManager
        :initial-slug="initialStudioSlug"
        :initial-tab="initialStudioTab"
        @updated="loadData" />
    </template>

    <!-- =========================================================================
         CHẾ ĐỘ 2: TÀI KHOẢN ADMIN HOẶC KHÁCH DU LỊCH (TRAVELER)
         ========================================================================= -->
    <template v-else>
      <div class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-8 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-2">
              <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {{ $t('settings.logged_in_badge') }}
              </span>
              <span
                :class="[
                  'inline-block px-3 py-1 rounded-full text-xs font-bold',
                  canPublish
                    ? 'bg-[#54713d] text-white'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                ]">
                {{ roleLabel }} · {{ canPublish ? $t('settings.can_publish_note') : $t('settings.read_only_note') }}
              </span>
            </div>
            <h1 class="text-2xl font-black">{{ $t('settings.heading') }}</h1>
            <p class="text-sm text-neutral-500 dark:text-neutral-400">{{ userEmail }}</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center p-1 rounded-full bg-neutral-100 dark:bg-neutral-800">
              <button
                type="button"
                @click="switchLanguage('vi')"
                :class="[
                  'px-3 py-1 rounded-full text-xs font-extrabold transition',
                  locale === 'vi' ? 'bg-[#54713d] text-white' : 'text-neutral-600 dark:text-neutral-300',
                ]">
                🇻🇳 {{ $t('general.vi_name') }}
              </button>
              <button
                type="button"
                @click="switchLanguage('en')"
                :class="[
                  'px-3 py-1 rounded-full text-xs font-extrabold transition',
                  locale === 'en' ? 'bg-[#54713d] text-white' : 'text-neutral-600 dark:text-neutral-300',
                ]">
                🇬🇧 {{ $t('general.en_name') }}
              </button>
            </div>
            <button
              type="button"
              @click="colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'"
              class="px-4 py-2 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:opacity-85 transition">
              {{ colorMode.value === 'dark' ? $t('settings.light_mode_btn') : $t('settings.dark_mode_btn') }}
            </button>
            <button
              type="button"
              @click="handleSignOut"
              class="px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold text-xs transition">
              {{ $t('settings.sign_out') }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <NuxtLink :to="localePath('/favorites')" class="p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 hover:opacity-90 transition">
            <div class="text-2xl font-black">{{ wishlist.length }}</div>
            <div class="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">{{ $t('settings.saved_places') }}</div>
          </NuxtLink>
          <div class="p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800">
            <div class="text-2xl font-black">{{ myPosts.length }}</div>
            <div class="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">
              Bài biên tập Admin đang quản lý
            </div>
          </div>
        </div>

        <label class="flex items-center gap-3 cursor-pointer text-sm font-semibold">
          <img v-if="avatarUrl" :src="avatarUrl" :alt="$t('settings.change_avatar')" class="w-16 h-16 rounded-full object-cover" />
          <span v-else class="w-16 h-16 rounded-full bg-neutral-200 dark:bg-neutral-800" />
          {{ $t('settings.change_avatar') }}
          <input type="file" accept="image/*" class="sr-only" @change="changeAvatar" />
        </label>

        <form @submit.prevent="updateProfile" class="flex flex-col sm:flex-row gap-3">
          <input
            v-model="displayName"
            type="text"
            required
            :placeholder="$t('settings.display_name_ph')"
            class="flex-1 h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm" />
          <button
            type="submit"
            :disabled="saving"
            class="px-6 h-11 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-bold text-sm transition active:scale-[0.99]">
            {{ saving ? $t('settings.saving') : $t('settings.save_display_name') }}
          </button>
        </form>
      </div>

      <div v-if="isAdmin" class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-8">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div class="flex items-center gap-2">
            <h2 class="text-xl font-bold">Bài biên tập của Admin (tách riêng với SMEs)</h2>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#53713a] text-white">{{ $t('settings.admin_badge') }}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="adminConsoleOpen = true"
              class="px-4 py-2 rounded-full bg-[#1c2b12] text-[#fbe454] hover:opacity-90 text-xs font-extrabold transition">
              👑 Trao quyền &amp; Toàn quyền
            </button>
            <NuxtLink
              :to="localePath('/manage-posts')"
              class="px-4 py-2 rounded-full bg-[#fbe454] text-[#1c2b12] hover:opacity-90 text-xs font-extrabold transition">
              Duyệt Page SMEs &amp; Quản lý bài →
            </NuxtLink>
            <NuxtLink
              :to="localePath('/create')"
              class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
              {{ $t('settings.publish_new_photo') }}
            </NuxtLink>
          </div>
        </div>

        <div v-if="!myPosts.length" class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center text-sm text-neutral-500">
          {{ $t('settings.no_posts_yet') }}
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            v-for="post in myPosts"
            :key="post.id"
            class="flex gap-3 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700">
            <img
              :src="(Array.isArray(post.images) && post.images[0]) || post.image_url"
              :alt="post.title"
              :class="['w-20 h-24 rounded-xl object-cover flex-shrink-0', getEffectFilterClass(post.image_effect)]" />
            <div class="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                <div class="text-sm font-bold line-clamp-1">{{ post.title }}</div>
                <div class="text-xs text-neutral-500 dark:text-neutral-400">{{ post.province || post.location }}</div>
              </div>
              <div class="flex items-center gap-2 mt-2">
                <NuxtLink
                  :to="localePath(`/create?edit=${post.id}`)"
                  class="px-3 py-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                  {{ $t('settings.edit_photo_effect') }}
                </NuxtLink>
                <button
                  type="button"
                  @click="deletePost(post.id)"
                  class="px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-bold">
                  {{ $t('general.delete') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        v-else-if="roleLoaded"
        class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1.5 max-w-xl">
          <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            {{ $t('settings.traveler_badge') }}
          </span>
          <h2 class="text-lg font-bold text-neutral-900 dark:text-white">
            {{ $t('settings.traveler_heading') }}
          </h2>
          <p class="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            {{ $t('settings.traveler_desc') }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2 flex-shrink-0">
          <NuxtLink
            :to="localePath('/favorites')"
            class="px-4 py-2 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200">
            {{ $t('settings.saved_places') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath('/b2b')"
            class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
            {{ $t('settings.b2b_cta') }}
          </NuxtLink>
        </div>
      </div>
    </template>
  </div>
</template>
