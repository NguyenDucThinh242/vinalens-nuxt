<!--app/components/AdminPowerConsole.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';

const supabase = useSupabaseClient<any>();
const localePath = useLocalePath();
const { isAdmin, userId } = useAccountRole();

const open = useState<boolean>('vinalens_admin_console_open', () => false);
const activeTab = ref<'accounts' | 'smes' | 'posts'>('accounts');
const loading = ref(false);
const busyId = ref<string | number | null>(null);

const accounts = ref<any[]>([]);
const businesses = ref<any[]>([]);
const allPosts = ref<any[]>([]);

const accountSearch = ref('');
const postSearch = ref('');

// Form tạo nhanh Page SME mới (tự động duyệt ngay)
const showCreateBiz = ref(false);
const creatingBiz = ref(false);
const uploadingBizCover = ref(false);
const newBiz = reactive({
  name: '',
  sector: 'Resort & Lưu trú',
  province: 'Ninh Bình',
  region: 'Đồng bằng sông Hồng',
  address: '',
  description: '',
  cover_url: '',
  contact_phone: '',
  owner_id: '' as string,
});

const allProvinces = computed(() =>
  VIETNAM_REGIONS.flatMap((r) => r.provinces.map((p) => ({ province: p.name, region: r.name })))
);

watch(
  () => newBiz.province,
  (prov) => {
    const found = allProvinces.value.find((x) => x.province === prov);
    if (found) newBiz.region = found.region;
  }
);

const loadAllAdminData = async () => {
  if (!isAdmin.value) return;
  loading.value = true;
  try {
    const [{ data: accData, error: accErr }, bizRes, { data: postData }] = await Promise.all([
      supabase.rpc('admin_list_accounts'),
      $fetch<any>('/api/businesses', { query: { all: '1' } }),
      supabase.from('posts').select('*').order('id', { ascending: false }),
    ]);

    if (accErr) throw accErr;
    accounts.value = Array.isArray(accData) ? accData : [];
    businesses.value = bizRes?.businesses || [];
    allPosts.value = postData || [];
  } catch (err: any) {
    push.error(err?.message || 'Không tải được dữ liệu Quản trị toàn quyền.');
  } finally {
    loading.value = false;
  }
};

watch(open, (val) => {
  if (val) loadAllAdminData();
});

const filteredAccounts = computed(() => {
  const q = accountSearch.value.trim().toLowerCase();
  if (!q) return accounts.value;
  return accounts.value.filter(
    (a) =>
      String(a.email || '').toLowerCase().includes(q) ||
      String(a.display_name || '').toLowerCase().includes(q)
  );
});

const filteredPosts = computed(() => {
  const q = postSearch.value.trim().toLowerCase();
  if (!q) return allPosts.value;
  return allPosts.value.filter(
    (p) =>
      String(p.title || '').toLowerCase().includes(q) ||
      String(p.province || p.location || '').toLowerCase().includes(q) ||
      String(p.author_name || '').toLowerCase().includes(q)
  );
});

// 1. TRAO QUYỀN TÀI KHOẢN (Đổi vai trò Traveler <-> Business, Cấp/Gỡ Admin, Gán Page SME)
const grantAccountRole = async (acc: any, nextRole: 'traveler' | 'business', nextAdmin: boolean, assignBizId?: number | null) => {
  busyId.value = acc.id;
  try {
    const { error } = await supabase.rpc('admin_grant_permissions', {
      p_target_user_id: acc.id,
      p_role: nextRole,
      p_make_admin: nextAdmin,
      p_assign_business_id: assignBizId || null,
    });
    if (error) throw error;
    push.success(`Đã cập nhật quyền cho ${acc.email}!`);
    await loadAllAdminData();
  } catch (err: any) {
    push.error(err?.message || 'Không thể trao quyền cho tài khoản này.');
  } finally {
    busyId.value = null;
  }
};

const onAssignBizToUser = async (acc: any, event: Event) => {
  const select = event.target as HTMLSelectElement;
  const bizId = Number(select.value);
  select.value = '';
  if (!bizId) return;
  await grantAccountRole(acc, 'business', Boolean(acc.is_admin), bizId);
};

// 2. THÊM / GÁN CHỦ / DUYỆT / XOÁ PAGE SME
const uploadNewBizCover = async (files: FileList | null) => {
  const file = files?.[0];
  if (!file || !userId.value) return;
  uploadingBizCover.value = true;
  try {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId.value}/admin-biz-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('post-images').upload(path, file);
    if (error) throw error;
    const { data: pub } = supabase.storage.from('post-images').getPublicUrl(path);
    if (pub?.publicUrl) newBiz.cover_url = pub.publicUrl;
  } catch (err: any) {
    push.error(err?.message || 'Không tải được ảnh bìa.');
  } finally {
    uploadingBizCover.value = false;
  }
};

const handleQuickCreateBiz = async () => {
  if (!newBiz.name.trim()) {
    push.error('Vui lòng nhập tên doanh nghiệp SME.');
    return;
  }
  creatingBiz.value = true;
  try {
    await $fetch('/api/businesses/onboarding', {
      method: 'POST',
      body: {
        name: newBiz.name.trim(),
        sector: newBiz.sector,
        province: newBiz.province,
        region: newBiz.region,
        address: newBiz.address.trim(),
        description: newBiz.description.trim(),
        cover_url: newBiz.cover_url || undefined,
        logo_url: newBiz.cover_url || undefined,
        contact_phone: newBiz.contact_phone.trim() || undefined,
        owner_id: newBiz.owner_id || null,
      },
    });
    if (newBiz.owner_id) {
      await supabase.rpc('admin_grant_permissions', {
        p_target_user_id: newBiz.owner_id,
        p_role: 'business',
        p_make_admin: Boolean(accounts.value.find((a) => a.id === newBiz.owner_id)?.is_admin),
        p_assign_business_id: null,
      });
    }
    push.success(`Đã thêm & duyệt ngay Page "${newBiz.name}"!`);
    newBiz.name = '';
    newBiz.address = '';
    newBiz.description = '';
    newBiz.cover_url = '';
    newBiz.contact_phone = '';
    newBiz.owner_id = '';
    showCreateBiz.value = false;
    await loadAllAdminData();
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.message || 'Không thể tạo Page SME.');
  } finally {
    creatingBiz.value = false;
  }
};

const changeBizOwner = async (biz: any, ownerIdRaw: string) => {
  busyId.value = `biz-${biz.id}`;
  try {
    const { error } = await supabase.rpc('admin_assign_business_owner', {
      p_business_id: biz.id,
      p_owner_id: ownerIdRaw || null,
    });
    if (error) throw error;
    push.success(`Đã cập nhật chủ sở hữu cho Page ${biz.name}!`);
    await loadAllAdminData();
  } catch (err: any) {
    push.error(err?.message || 'Không thể gán chủ sở hữu.');
  } finally {
    busyId.value = null;
  }
};

const toggleBizStatus = async (biz: any) => {
  const nextStatus = biz.status === 'approved' ? 'pending' : 'approved';
  busyId.value = `biz-${biz.id}`;
  try {
    await $fetch(`/api/businesses/${biz.slug}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    biz.status = nextStatus;
    push.success(nextStatus === 'approved' ? `Đã duyệt Page ${biz.name}!` : `Đã tạm ẩn Page ${biz.name}.`);
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không đổi được trạng thái Page.');
  } finally {
    busyId.value = null;
  }
};

const deleteBusiness = async (biz: any) => {
  if (!confirm(`Xoá vĩnh viễn Page SME "${biz.name}"? Các bài đăng cũ sẽ được gỡ liên kết khỏi Page này.`)) return;
  busyId.value = `biz-${biz.id}`;
  try {
    await $fetch(`/api/businesses/${biz.slug}`, { method: 'DELETE' });
    businesses.value = businesses.value.filter((b) => b.id !== biz.id);
    push.success(`Đã xoá Page "${biz.name}"!`);
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá Page SME.');
  } finally {
    busyId.value = null;
  }
};

// 3. THÊM / ẨN / XOÁ MỌI BÀI ĐĂNG TRÊN HỆ THỐNG
const togglePostVisible = async (post: any) => {
  const nextVal = post.is_published === false;
  busyId.value = `post-${post.id}`;
  try {
    await $fetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      body: { is_published: nextVal },
    });
    post.is_published = nextVal;
    push.success(nextVal ? 'Đã hiện bài đăng!' : 'Đã ẩn bài đăng!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể cập nhật bài đăng.');
  } finally {
    busyId.value = null;
  }
};

const deleteAnyPost = async (post: any) => {
  if (!confirm(`Xoá vĩnh viễn bài đăng "${post.title}"?`)) return;
  busyId.value = `post-${post.id}`;
  try {
    await $fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    allPosts.value = allPosts.value.filter((p) => p.id !== post.id);
    push.success('Đã xoá bài đăng!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá bài đăng.');
  } finally {
    busyId.value = null;
  }
};
</script>

<template>
  <div v-if="isAdmin" data-vl-admin-editor="1" class="inline-flex">
    <!-- Nút mở Bảng Trao quyền & Toàn quyền Admin -->
    <button
      type="button"
      @click="open = true"
      class="flex items-center gap-1.5 rounded-full px-3.5 py-2 shadow-2xl border border-[#fbe454]/40 bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold tracking-wide transition active:scale-95">
      <span>👑</span>
      <span>Trao quyền &amp; Quản trị</span>
    </button>

    <!-- Hộp thoại Quản trị Toàn quyền (Super Admin Console) -->
    <Transition name="dropdown">
      <div
        v-if="open"
        class="fixed inset-0 z-[110] bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        @click.self="open = false">
        <div
          class="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-[28px] bg-white dark:bg-[#161815] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden">
          <!-- Header -->
          <div class="bg-gradient-to-r from-[#1c2b12] via-[#2e441f] to-[#54713d] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">
                👑 Toàn quyền Quản trị viên · Super Admin
              </div>
              <h2 class="text-base sm:text-lg font-black">
                Trao quyền Tài khoản · Thêm &amp; Xoá mọi nội dung trên VINALENS
              </h2>
            </div>
            <button
              type="button"
              @click="open = false"
              class="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center font-bold text-sm">
              ✕
            </button>
          </div>

          <!-- Tabs -->
          <div class="px-5 pt-3 pb-2.5 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 bg-[#faf9f5] dark:bg-[#1c1f1a]">
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                @click="activeTab = 'accounts'"
                :class="[
                  'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition',
                  activeTab === 'accounts'
                    ? 'bg-[#54713d] text-white shadow-xs'
                    : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
                ]">
                🔑 Trao quyền Tài khoản ({{ accounts.length }})
              </button>
              <button
                type="button"
                @click="activeTab = 'smes'"
                :class="[
                  'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition',
                  activeTab === 'smes'
                    ? 'bg-[#54713d] text-white shadow-xs'
                    : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
                ]">
                🏨 Thêm / Xoá Page SME ({{ businesses.length }})
              </button>
              <button
                type="button"
                @click="activeTab = 'posts'"
                :class="[
                  'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition',
                  activeTab === 'posts'
                    ? 'bg-[#54713d] text-white shadow-xs'
                    : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200',
                ]">
                📝 Thêm / Xoá Bài đăng ({{ allPosts.length }})
              </button>
            </div>

            <button
              type="button"
              @click="loadAllAdminData"
              class="px-3 py-1.5 rounded-full bg-neutral-200/70 dark:bg-neutral-800 text-[11px] font-bold hover:opacity-85">
              ↻ Làm mới
            </button>
          </div>

          <!-- Nội dung cuộn -->
          <div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div v-if="loading" class="py-14 text-center text-sm font-bold text-neutral-500">
              Đang tải dữ liệu toàn hệ thống...
            </div>

            <!-- ===================================================
                 TAB 1: TRAO QUYỀN TÀI KHOẢN
                 =================================================== -->
            <template v-else-if="activeTab === 'accounts'">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p class="text-xs text-neutral-500">
                  Bấm trực tiếp để nâng tài khoản Khách lên <strong>Doanh nghiệp (SME)</strong>, gán quản lý Page SME hoặc cấp quyền <strong>Admin</strong>.
                </p>
                <input
                  v-model="accountSearch"
                  type="search"
                  placeholder="Tìm theo email hoặc tên..."
                  class="sm:w-64 h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
              </div>

              <div class="space-y-2.5">
                <div
                  v-for="acc in filteredAccounts"
                  :key="acc.id"
                  class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span
                        v-if="acc.is_admin"
                        class="px-2 py-0.5 rounded-full bg-[#1c2b12] text-[#fbe454] text-[10px] font-black uppercase">
                        👑 ADMIN
                      </span>
                      <span
                        :class="[
                          'px-2 py-0.5 rounded-full text-[10px] font-black uppercase',
                          acc.role === 'business'
                            ? 'bg-[#54713d] text-white'
                            : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200',
                        ]">
                        {{ acc.role === 'business' ? 'Doanh nghiệp (SME)' : 'Khách du lịch' }}
                      </span>
                      <span class="font-extrabold text-sm text-neutral-900 dark:text-white truncate">
                        {{ acc.display_name }}
                      </span>
                    </div>
                    <div class="text-xs text-neutral-500 truncate">{{ acc.email }}</div>
                    <div v-if="Array.isArray(acc.businesses) && acc.businesses.length" class="flex flex-wrap gap-1.5 pt-0.5">
                      <span
                        v-for="b in acc.businesses"
                        :key="b.id"
                        class="px-2 py-0.5 rounded-md bg-[#fbe454]/30 text-[#1c2b12] dark:text-[#fbe454] text-[11px] font-bold">
                        🏨 Đang quản lý: {{ b.name }}
                      </span>
                    </div>
                  </div>

                  <!-- Cụm nút Trao quyền 1 chạm -->
                  <div class="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      :disabled="busyId === acc.id"
                      @click="grantAccountRole(acc, acc.role === 'business' ? 'traveler' : 'business', Boolean(acc.is_admin))"
                      class="px-3 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 hover:border-[#54713d] text-[11px] font-extrabold transition">
                      {{ acc.role === 'business' ? 'Chuyển về Du khách' : '⚡ Trao quyền SME' }}
                    </button>

                    <select
                      :disabled="busyId === acc.id"
                      @change="onAssignBizToUser(acc, $event)"
                      class="h-7 px-2.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-[11px] font-bold outline-none">
                      <option value="">+ Gán Page SME...</option>
                      <option v-for="b in businesses" :key="b.id" :value="b.id">
                        Gán: {{ b.name }}
                      </option>
                    </select>

                    <button
                      type="button"
                      :disabled="busyId === acc.id || (acc.is_admin && acc.id === userId)"
                      @click="grantAccountRole(acc, acc.role, !acc.is_admin)"
                      :class="[
                        'px-3 py-1.5 rounded-full text-[11px] font-extrabold transition disabled:opacity-40',
                        acc.is_admin
                          ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                          : 'bg-[#fbe454] text-[#1c2b12] hover:bg-[#f2d635]',
                      ]">
                      {{ acc.is_admin ? (acc.id === userId ? 'Admin (Bạn)' : 'Gỡ Admin') : '👑 Cấp Admin' }}
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <!-- ===================================================
                 TAB 2: THÊM / GÁN CHỦ / XOÁ PAGE SME
                 =================================================== -->
            <template v-else-if="activeTab === 'smes'">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs text-neutral-500">
                  Admin có thể tạo mới Page SME (được duyệt hiển thị ngay), đổi chủ tài khoản hoặc xoá bất kỳ Page nào.
                </p>
                <button
                  type="button"
                  @click="showCreateBiz = !showCreateBiz"
                  class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition">
                  {{ showCreateBiz ? 'Đóng khung tạo' : '+ Thêm nhanh Page SME mới' }}
                </button>
              </div>

              <!-- Form tạo nhanh Page SME -->
              <div
                v-if="showCreateBiz"
                class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/80 border border-[#54713d] p-4 space-y-3">
                <div class="text-xs font-black uppercase text-[#54713d] dark:text-[#fbe454]">
                  Tạo &amp; Duyệt ngay Page Doanh nghiệp mới
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    v-model="newBiz.name"
                    type="text"
                    placeholder="Tên Homestay / Quán / SME *"
                    class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs font-bold outline-none" />
                  <select
                    v-model="newBiz.sector"
                    class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs font-bold outline-none">
                    <option value="Resort & Lưu trú">Resort &amp; Lưu trú</option>
                    <option value="Làng nghề & Thủ công">Làng nghề &amp; Thủ công</option>
                    <option value="Tour & Trải nghiệm">Tour &amp; Trải nghiệm</option>
                    <option value="Văn hoá & Đặc sản">Văn hoá &amp; Đặc sản</option>
                  </select>
                  <select
                    v-model="newBiz.province"
                    class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs font-bold outline-none">
                    <option v-for="item in allProvinces" :key="item.province" :value="item.province">
                      {{ item.province }}
                    </option>
                  </select>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    v-model="newBiz.address"
                    type="text"
                    placeholder="Địa chỉ cụ thể"
                    class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs outline-none" />
                  <input
                    v-model="newBiz.contact_phone"
                    type="text"
                    placeholder="SĐT / Zalo liên hệ"
                    class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs outline-none" />
                  <select
                    v-model="newBiz.owner_id"
                    class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs font-bold outline-none">
                    <option value="">Chưa gán chủ (Admin giữ)</option>
                    <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                      Chủ: {{ acc.email }}
                    </option>
                  </select>
                </div>

                <textarea
                  v-model="newBiz.description"
                  rows="2"
                  placeholder="Mô tả ngắn giới thiệu doanh nghiệp..."
                  class="w-full p-3 rounded-xl bg-white dark:bg-neutral-900 text-xs outline-none"></textarea>

                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label class="px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-dashed border-neutral-400 text-xs font-bold cursor-pointer">
                    {{ uploadingBizCover ? 'Đang tải ảnh...' : newBiz.cover_url ? '✓ Đã có ảnh bìa (Bấm để đổi)' : '📷 Tải ảnh bìa SME' }}
                    <input type="file" accept="image/*" class="sr-only" @change="(e) => uploadNewBizCover((e.target as HTMLInputElement).files)" />
                  </label>

                  <button
                    type="button"
                    :disabled="creatingBiz"
                    @click="handleQuickCreateBiz"
                    class="px-5 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold">
                    {{ creatingBiz ? 'Đang tạo...' : '✓ Tạo & Duyệt Page ngay' }}
                  </button>
                </div>
              </div>

              <!-- Danh sách Page SME -->
              <div class="space-y-2.5">
                <div
                  v-for="biz in businesses"
                  :key="biz.id"
                  class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <img
                      v-if="biz.cover_url || biz.logo_url"
                      :src="biz.cover_url || biz.logo_url"
                      :alt="biz.name"
                      class="w-14 h-14 rounded-xl object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-700" />
                    <div class="min-w-0 space-y-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span
                          :class="[
                            'px-2 py-0.5 rounded-full text-[10px] font-black uppercase',
                            biz.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                          ]">
                          {{ biz.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt' }}
                        </span>
                        <span class="font-extrabold text-sm text-neutral-900 dark:text-white truncate">{{ biz.name }}</span>
                      </div>
                      <div class="text-xs text-neutral-500 truncate">{{ biz.province }} · {{ biz.sector }}</div>
                      <div class="flex items-center gap-1.5 text-[11px]">
                        <span class="text-neutral-500 font-semibold">Chủ Page:</span>
                        <select
                          :value="biz.owner_id || ''"
                          @change="changeBizOwner(biz, ($event.target as HTMLSelectElement).value)"
                          class="h-6 px-2 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-[11px] font-bold outline-none max-w-[210px]">
                          <option value="">-- Chưa gán tài khoản --</option>
                          <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                            {{ acc.email }}
                          </option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                    <NuxtLink
                      :to="localePath(`/business/${biz.slug}?edit=1`)"
                      @click="open = false"
                      class="px-3 py-1.5 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                      Sửa Page
                    </NuxtLink>
                    <button
                      type="button"
                      :disabled="busyId === `biz-${biz.id}`"
                      @click="toggleBizStatus(biz)"
                      class="px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold">
                      {{ biz.status === 'approved' ? 'Tạm ẩn' : 'Duyệt' }}
                    </button>
                    <button
                      type="button"
                      :disabled="busyId === `biz-${biz.id}`"
                      @click="deleteBusiness(biz)"
                      class="px-3 py-1.5 rounded-full bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-extrabold">
                      🗑 Xoá Page
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <!-- ===================================================
                 TAB 3: THÊM / XOÁ MỌI BÀI ĐĂNG TOÀN HỆ THỐNG
                 =================================================== -->
            <template v-else-if="activeTab === 'posts'">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <input
                  v-model="postSearch"
                  type="search"
                  placeholder="Tìm bài đăng theo tiêu đề, tỉnh, tác giả..."
                  class="flex-1 min-w-[220px] h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
                <NuxtLink
                  :to="localePath('/create')"
                  @click="open = false"
                  class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold">
                  + Thêm bài đăng mới
                </NuxtLink>
              </div>

              <div class="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
                <div
                  v-for="p in filteredPosts"
                  :key="p.id"
                  class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 p-3 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <img
                      v-if="(Array.isArray(p.images) && p.images[0]) || p.image_url"
                      :src="(Array.isArray(p.images) && p.images[0]) || p.image_url"
                      :alt="p.title"
                      class="w-12 h-12 rounded-xl object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-700" />
                    <div v-else class="w-12 h-12 rounded-xl bg-neutral-900 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                      VIDEO
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs font-extrabold text-neutral-900 dark:text-white truncate">{{ p.title }}</div>
                      <div class="text-[11px] text-neutral-500 truncate">
                        #{{ p.id }} · {{ p.province || p.location }} · {{ p.author_name }}
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 flex-shrink-0">
                    <NuxtLink
                      :to="localePath(`/create?edit=${p.id}`)"
                      @click="open = false"
                      class="px-2.5 py-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                      Sửa
                    </NuxtLink>
                    <button
                      type="button"
                      :disabled="busyId === `post-${p.id}`"
                      @click="togglePostVisible(p)"
                      class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold">
                      {{ p.is_published !== false ? 'Ẩn' : 'Hiện' }}
                    </button>
                    <button
                      type="button"
                      :disabled="busyId === `post-${p.id}`"
                      @click="deleteAnyPost(p)"
                      class="px-2.5 py-1 rounded-full bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-extrabold">
                      🗑 Xoá
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
