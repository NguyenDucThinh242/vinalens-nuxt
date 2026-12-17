<!--app/pages/settings.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { getEffectFilterClass } from '~/utils/imageEffects';
import { useAccountRole } from '~/composables/useAccountRole';

useHead({ title: 'Tài khoản & Quản lý bài đăng' });

const supabase = useSupabaseClient<any>();
const user = useSupabaseUser();
const session = useSupabaseSession();
const localePath = useLocalePath();
const colorMode = useColorMode();
const { wishlist } = useWishlist();
const { canPublish, isAdmin, roleLabel } = useAccountRole();

const userId = computed(() => user.value?.sub || session.value?.user?.id || null);
const userEmail = computed(() => (user.value as any)?.email || session.value?.user?.email || '');

const displayName = ref('');
const saving = ref(false);
const avatarUrl = ref('');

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
    push.success('Đã đổi ảnh đại diện!');
  } catch (err: any) {
    push.error(err?.message || 'Không đổi được ảnh đại diện.');
  }
  input.value = '';
};
const myPosts = ref<any[]>([]);

const loadData = async () => {
  if (!userId.value) return;
  const { data: adminFlag } = await supabase.rpc('is_admin');
  isAdmin.value = Boolean(adminFlag);

  const postsQuery = isAdmin.value
    ? supabase.from('posts').select('*').order('created_at', { ascending: false })
    : supabase.from('posts').select('*').eq('user_id', userId.value).order('created_at', { ascending: false });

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
    push.success('Đã cập nhật hồ sơ thành công!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể cập nhật hồ sơ.');
  } finally {
    saving.value = false;
  }
};

const deletePost = async (id: number) => {
  try {
    await $fetch(`/api/posts/${id}`, { method: 'DELETE' });
    myPosts.value = myPosts.value.filter((p) => p.id !== id);
    push.success('Đã xoá bài ghim!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.statusMessage || 'Không thể xoá bài đăng này.');
  }
};

const handleSignOut = async () => {
  await supabase.auth.signOut();
  push.info('Bạn đã đăng xuất.');
  await navigateTo(localePath('/'));
};
</script>

<template>
  <div class="max-w-4xl mx-auto p-4 lg:p-6 space-y-6">
    <div class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-8 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Đã đăng nhập
            </span>
            <span
              :class="[
                'inline-block px-3 py-1 rounded-full text-xs font-bold',
                canPublish
                  ? 'bg-[#54713d] text-white'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
              ]">
              {{ roleLabel }} · {{ canPublish ? 'Được đăng content' : 'Chỉ xem, lưu & bình luận' }}
            </span>
          </div>
          <h1 class="text-2xl font-black">Tài khoản & Cài đặt VINALENS</h1>
          <p class="text-sm text-neutral-500 dark:text-neutral-400">{{ userEmail }}</p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'"
            class="px-4 py-2 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:opacity-85 transition">
            {{ colorMode.value === 'dark' ? '☀️ Giao diện Sáng' : '🌙 Dark Mode' }}
          </button>
          <button
            type="button"
            @click="handleSignOut"
            class="px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold text-xs transition">
            Đăng xuất
          </button>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <NuxtLink :to="localePath('/favorites')" class="p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 hover:opacity-90 transition">
          <div class="text-2xl font-black">{{ wishlist.length }}</div>
          <div class="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">Địa điểm đã lưu</div>
        </NuxtLink>
        <div class="p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800">
          <div class="text-2xl font-black">{{ myPosts.length }}</div>
          <div class="text-xs text-neutral-500 dark:text-neutral-400 font-semibold">
            {{ isAdmin ? 'Tổng bài ghim đang quản lý' : 'Bài ghim bạn đã đăng' }}
          </div>
        </div>
      </div>

      <label class="flex items-center gap-3 cursor-pointer text-sm font-semibold">
        <img v-if="avatarUrl" :src="avatarUrl" alt="Ảnh đại diện" class="w-16 h-16 rounded-full object-cover" />
        <span v-else class="w-16 h-16 rounded-full bg-neutral-200 dark:bg-neutral-800" />
        Đổi ảnh đại diện
        <input type="file" accept="image/*" class="sr-only" @change="changeAvatar" />
      </label>

      <form @submit.prevent="updateProfile" class="flex flex-col sm:flex-row gap-3">
        <input
          v-model="displayName"
          type="text"
          required
          placeholder="Tên hiển thị"
          class="flex-1 h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm" />
        <button
          type="submit"
          :disabled="saving"
          class="px-6 h-11 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-bold text-sm transition active:scale-[0.99]">
          {{ saving ? 'Đang lưu...' : 'Lưu tên hiển thị' }}
        </button>
      </form>
    </div>

    <!-- Quản lý bài đăng: CHỈ dành cho Doanh nghiệp / Admin -->
    <div v-if="canPublish" class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-8">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <h2 class="text-xl font-bold">{{ isAdmin ? 'Quản lý toàn bộ bài đăng (Admin)' : 'Quản lý bài đăng của bạn' }}</h2>
          <span v-if="isAdmin" class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#53713a] text-white">ADMIN</span>
        </div>
        <div class="flex items-center gap-2">
          <NuxtLink
            :to="localePath('/manage-posts')"
            class="px-4 py-2 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:opacity-85 text-xs font-bold transition">
            {{ $t('nav.manage_posts') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath('/create')"
            class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
            + Đăng ảnh mới
          </NuxtLink>
        </div>
      </div>

      <div v-if="!myPosts.length" class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center text-sm text-neutral-500">
        Bạn chưa đăng bài ghim nào. Bấm <strong>+ Đăng ảnh mới</strong> để tải ảnh từ máy và chọn hiệu ứng ngay!
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          v-for="post in myPosts"
          :key="post.id"
          class="flex gap-3 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200/70 dark:border-neutral-700">
          <img
            :src="post.image_url"
            :alt="post.title"
            :class="['w-20 h-24 rounded-xl object-cover flex-shrink-0', getEffectFilterClass(post.image_effect)]" />
          <div class="flex-1 min-w-0 flex flex-col justify-between">
            <div>
              <div class="text-sm font-bold line-clamp-1">{{ post.title }}</div>
              <div class="text-xs text-neutral-500 dark:text-neutral-400">{{ post.province || post.location }} · {{ post.image_effect || 'none' }}</div>
            </div>
            <div class="flex items-center gap-2 mt-2">
              <NuxtLink
                :to="localePath(`/create?edit=${post.id}`)"
                class="px-3 py-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                Sửa ảnh / Effect
              </NuxtLink>
              <button
                type="button"
                @click="deletePost(post.id)"
                class="px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-bold">
                Xoá
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-else
      class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 lg:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="space-y-1.5 max-w-xl">
        <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          Quyền tài khoản Khách du lịch
        </span>
        <h2 class="text-lg font-bold text-neutral-900 dark:text-white">
          Xem ảnh 4K, lưu điểm đến &amp; bình luận trải nghiệm
        </h2>
        <p class="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
          Tài khoản Khách du lịch không có chức năng đăng content mới. Nếu bạn là thương hiệu/SME muốn đăng câu chuyện &amp; hình ảnh lên VINALENS, hãy đăng nhập với vai trò <strong>Doanh nghiệp</strong> hoặc xem các gói hợp tác B2B.
        </p>
      </div>
      <div class="flex flex-wrap gap-2 flex-shrink-0">
        <NuxtLink
          :to="localePath('/favorites')"
          class="px-4 py-2 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200">
          Địa điểm đã lưu
        </NuxtLink>
        <NuxtLink
          :to="localePath('/b2b')"
          class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-bold transition">
          Dịch vụ Doanh nghiệp B2B →
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
