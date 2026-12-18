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
const myBusinesses = ref<any[]>([]);
const allBusinesses = ref<any[]>([]);
const loading = ref(true);

// Tách riêng vùng quản lý của Admin: 'editorial' (bài biên tập Admin) | 'smes' (bài của các SMEs) | 'pages' (quản lý & duyệt Page SMEs)
const adminTab = ref<'editorial' | 'smes' | 'pages'>('editorial');
const selectedSmeId = ref<number | 'all'>('all');

const businessMap = computed<Record<number, any>>(() => {
  const map: Record<number, any> = {};
  const list = isAdmin.value ? allBusinesses.value : myBusinesses.value;
  for (const b of list) map[b.id] = b;
  return map;
});

const editorialPosts = computed(() => posts.value.filter((p) => !p.business_id));
const smePosts = computed(() => {
  const list = posts.value.filter((p) => Boolean(p.business_id));
  if (selectedSmeId.value === 'all') return list;
  return list.filter((p) => Number(p.business_id) === Number(selectedSmeId.value));
});

const displayedPosts = computed(() => {
  if (!isAdmin.value) return posts.value;
  return adminTab.value === 'smes' ? smePosts.value : editorialPosts.value;
});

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

    if (isAdmin.value) {
      const [{ data, error }, bizRes] = await Promise.all([
        supabase.from('posts').select('*').order('id', { ascending: false }),
        $fetch<any>('/api/businesses', { query: { all: '1' } }),
      ]);
      if (error) {
        push.error(error.message || 'Không thể tải danh sách bài đăng.');
        return;
      }
      posts.value = data || [];
      allBusinesses.value = bizRes?.businesses || [];
    } else {
      // Tài khoản SME: chỉ lấy Page SME của chính tài khoản này & các bài thuộc SME này
      const bizRes = await $fetch<any>('/api/businesses', { query: { mine: '1' } });
      myBusinesses.value = bizRes?.businesses || [];
      const ownedBizIds = myBusinesses.value.map((b: any) => Number(b.id));

      let q = supabase.from('posts').select('*').order('id', { ascending: false });
      if (ownedBizIds.length) {
        q = q.or(`user_id.eq.${userId.value},business_id.in.(${ownedBizIds.join(',')})`);
      } else {
        q = q.eq('user_id', userId.value);
      }

      const { data, error } = await q;
      if (error) {
        push.error(error.message || 'Không thể tải danh sách bài đăng.');
        return;
      }
      posts.value = data || [];
    }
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

const adminConsoleOpen = useState<boolean>('vinalens_admin_console_open', () => false);

const removeBusinessPage = async (biz: any) => {
  if (!isAdmin.value) return;
  if (!confirm(`Xoá vĩnh viễn Page SME "${biz.name}"?`)) return;
  try {
    await $fetch(`/api/businesses/${biz.slug}`, { method: 'DELETE' });
    allBusinesses.value = allBusinesses.value.filter((b) => b.id !== biz.id);
    push.success(`Đã xoá Page ${biz.name}!`);
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá Page SME.');
  }
};

const toggleBusinessStatus = async (biz: any) => {
  if (!isAdmin.value) return;
  const nextStatus = biz.status === 'approved' ? 'pending' : 'approved';
  try {
    await $fetch(`/api/businesses/${biz.slug}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    biz.status = nextStatus;
    push.success(nextStatus === 'approved' ? `Đã duyệt hiển thị Page ${biz.name}!` : `Đã tạm ẩn Page ${biz.name}.`);
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể đổi trạng thái Page SME.');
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

    <div v-else class="space-y-6">
      <!-- KHU VỰC DÀNH RIÊNG CHO SME (KHÔNG PHẢI ADMIN): QUẢN LÝ TRANG DOANH NGHIỆP CỦA MÌNH -->
      <section
        v-if="!loading && !isAdmin"
        class="rounded-[28px] bg-gradient-to-br from-[#233318] via-[#3f572c] to-[#54713d] text-white p-5 sm:p-7 shadow-md space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[#fbe454] text-[10px] font-black uppercase tracking-wider mb-1">
              Khu vực Quản trị SME độc lập
            </span>
            <h2 class="text-lg sm:text-xl font-black">Trang Doanh nghiệp (Page) của bạn</h2>
            <p class="text-xs text-white/80">
              Bạn toàn quyền cập nhật ảnh bìa, giới thiệu, bảng giá tham khảo và bài đăng riêng của cơ sở mình.
            </p>
          </div>
          <NuxtLink
            v-if="!myBusinesses.length"
            :to="localePath('/business/onboarding')"
            class="px-4 py-2.5 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-extrabold">
            + Tạo Trang Doanh nghiệp →
          </NuxtLink>
        </div>

        <div v-if="myBusinesses.length" class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div
            v-for="mb in myBusinesses"
            :key="mb.id"
            class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3.5 flex items-center gap-3.5">
            <img
              v-if="mb.cover_url || mb.logo_url"
              :src="mb.cover_url || mb.logo_url"
              :alt="mb.name"
              class="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-white/20" />
            <div class="flex-1 min-w-0 space-y-1.5">
              <div class="flex items-center gap-1.5">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full text-[10px] font-black uppercase',
                    mb.status === 'approved' ? 'bg-[#fbe454] text-[#1c2b12]' : 'bg-amber-200 text-amber-950',
                  ]">
                  {{ mb.status === 'approved' ? 'Đang hiển thị' : 'Chờ duyệt' }}
                </span>
                <span class="text-[11px] text-white/75 truncate">{{ mb.province }}</span>
              </div>
              <div class="font-extrabold text-sm truncate">{{ mb.name }}</div>
              <div class="flex flex-wrap items-center gap-2 pt-0.5">
                <NuxtLink
                  :to="localePath(`/business/${mb.slug}?edit=1`)"
                  class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-[11px] font-extrabold hover:opacity-95">
                  Quản lý &amp; Sửa Page →
                </NuxtLink>
                <NuxtLink
                  :to="localePath(`/create?businessId=${mb.id}&province=${encodeURIComponent(mb.province)}`)"
                  class="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold">
                  + Đăng bài cho Page
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- KHUNG CHÍNH QUẢN LÝ BÀI ĐĂNG (TÁCH RÕ ADMIN VS SME) -->
      <div class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 sm:p-8 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span
                :class="[
                  'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider',
                  isAdmin
                    ? 'bg-[#1c2b12] text-[#fbe454]'
                    : 'bg-[#54713d]/15 text-[#54713d] dark:bg-[#54713d]/35 dark:text-[#fbe454]',
                ]">
                {{ isAdmin ? 'QUẢN TRỊ HỆ THỐNG (ADMIN)' : 'QUẢN LÝ BÀI ĐĂNG SME' }}
              </span>
            </div>
            <h1 class="text-2xl font-black text-neutral-900 dark:text-white">
              {{ isAdmin ? ' Trung tâm Quản lý Nội dung & Đối tác SME' : $t('manage_posts.title') }}
            </h1>
            <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
              {{
                isAdmin
                  ? 'Tách riêng bài biên tập của Admin và khu vực bài đăng / trang hồ sơ của các doanh nghiệp SMEs.'
                  : $t('manage_posts.subtitle')
              }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="isAdmin"
              type="button"
              @click="adminConsoleOpen = true"
              class="px-4 py-2 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold transition">
              👑 Trao quyền &amp; Quản trị
            </button>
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

        <!-- THANH TÁCH TAB CHỈ DÀNH CHO ADMIN -->
        <div v-if="isAdmin && !loading" class="space-y-3 border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="adminTab = 'editorial'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold transition',
                adminTab === 'editorial'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300',
              ]">
              Bài biên tập Admin ({{ editorialPosts.length }})
            </button>
            <button
              type="button"
              @click="adminTab = 'smes'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold transition',
                adminTab === 'smes'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300',
              ]">
              Bài đăng của SMEs ({{ posts.filter((p) => Boolean(p.business_id)).length }})
            </button>
            <button
              type="button"
              @click="adminTab = 'pages'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold transition',
                adminTab === 'pages'
                  ? 'bg-[#1c2b12] text-[#fbe454] shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300',
              ]">
              Danh sách Page SMEs ({{ allBusinesses.length }})
            </button>
          </div>

          <!-- Bộ lọc từng SME khi Admin xem tab Bài đăng của SMEs -->
          <div v-if="adminTab === 'smes' && allBusinesses.length" class="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              @click="selectedSmeId = 'all'"
              :class="[
                'px-3 py-1 rounded-full text-[11px] font-bold transition',
                selectedSmeId === 'all'
                  ? 'bg-[#fbe454] text-[#1c2b12]'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300',
              ]">
              Tất cả SMEs
            </button>
            <button
              v-for="b in allBusinesses"
              :key="b.id"
              type="button"
              @click="selectedSmeId = b.id"
              :class="[
                'px-3 py-1 rounded-full text-[11px] font-bold transition',
                selectedSmeId === b.id
                  ? 'bg-[#fbe454] text-[#1c2b12]'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300',
              ]">
              {{ b.name }}
            </button>
          </div>
        </div>

        <div v-if="loading" class="text-sm text-neutral-500 py-10 text-center">
          {{ $t('general.loading') }}
        </div>

        <!-- TAB ADMIN QUẢN LÝ & DUYỆT PAGE CỦA CÁC SMEs -->
        <div v-else-if="isAdmin && adminTab === 'pages'" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="biz in allBusinesses"
            :key="biz.id"
            class="flex gap-3.5 p-4 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10">
            <img
              v-if="biz.cover_url || biz.logo_url"
              :src="biz.cover_url || biz.logo_url"
              :alt="biz.name"
              class="w-24 h-24 rounded-xl object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-700" />
            <div class="flex-1 min-w-0 flex flex-col justify-between gap-2">
              <div>
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span
                    :class="[
                      'px-2 py-0.5 rounded-full text-[10px] font-black uppercase',
                      biz.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                    ]">
                    {{ biz.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt' }}
                  </span>
                  <span class="text-[11px] text-neutral-500 truncate">{{ biz.province }}</span>
                </div>
                <div class="text-sm font-extrabold text-neutral-900 dark:text-white truncate">{{ biz.name }}</div>
                <div class="text-xs text-neutral-500 truncate">{{ biz.sector }} · {{ biz.address }}</div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <NuxtLink
                  :to="localePath(`/business/${biz.slug}`)"
                  class="px-3 py-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                  Mở Page →
                </NuxtLink>
                <button
                  type="button"
                  @click="toggleBusinessStatus(biz)"
                  class="px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold">
                  {{ biz.status === 'approved' ? 'Tạm ẩn Page' : 'Duyệt Page' }}
                </button>
                <button
                  type="button"
                  @click="removeBusinessPage(biz)"
                  class="px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-extrabold">
                  🗑 Xoá Page
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- DANH SÁCH BÀI ĐĂNG -->
        <div
          v-else-if="!displayedPosts.length"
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
            v-for="post in displayedPosts"
            :key="post.id"
            class="flex gap-3.5 p-3.5 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10">
            <video
              v-if="post.video_url && !((Array.isArray(post.images) && post.images[0]) || post.image_url)"
              :src="post.video_url"
              muted
              playsinline
              preload="metadata"
              :class="['w-24 h-28 rounded-xl object-cover flex-shrink-0 bg-neutral-900', getEffectFilterClass(post.image_effect)]" />
            <img
              v-else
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

                <!-- Nhãn nhận diện bài thuộc SME nào -->
                <NuxtLink
                  v-if="post.business_id && businessMap[post.business_id]"
                  :to="localePath(`/business/${businessMap[post.business_id].slug}`)"
                  class="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#54713d] dark:text-[#fbe454] hover:underline truncate max-w-full">
                  <span>🏨 {{ businessMap[post.business_id].name }}</span>
                </NuxtLink>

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
  </div>
</template>
