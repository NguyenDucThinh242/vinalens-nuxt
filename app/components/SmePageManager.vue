<!--app/components/SmePageManager.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { getEffectFilterClass } from '~/utils/imageEffects';
import { POST_CATEGORIES } from '~~/shared/constants/categories';

const props = defineProps<{
  initialSlug?: string;
  initialTab?: 'insights' | 'posts' | 'offerings' | 'about' | 'reviews';
}>();

const emit = defineEmits<{
  (e: 'updated'): void;
}>();

const supabase = useSupabaseClient<any>();
const localePath = useLocalePath();
const { locale } = useI18n();
const { userId, isAdmin } = useAccountRole();

const loading = ref(true);
const saving = ref(false);
const activeTab = ref<'insights' | 'posts' | 'offerings' | 'about' | 'reviews'>(props.initialTab || 'insights');
const postFilter = ref<'all' | 'visible' | 'hidden'>('all');

const businesses = ref<any[]>([]);
const selectedSlug = ref<string>(props.initialSlug || '');
const activeBiz = ref<any | null>(null);
const posts = ref<any[]>([]);
const reviews = ref<any[]>([]);
const stats = ref<any | null>(null);

const uploadingKey = ref<string | null>(null);
const draggingKey = ref<string | null>(null);

const form = reactive({
  name: '',
  sector: 'Resort & Lưu trú',
  description: '',
  logo_url: '',
  cover_url: '',
  gallery: [] as string[],
  address: '',
  geo_lat: '',
  geo_lng: '',
  nearby_area: '',
  contact_phone: '',
  contact_email: '',
  website_url: '',
  amenitiesText: '',
  offerings: [] as Array<{
    name: string;
    description: string;
    price: number;
    unit: string;
    image_url: string;
  }>,
});

const isApproved = computed(() => activeBiz.value?.status === 'approved');
const canEditApproved = computed(() => Boolean(activeBiz.value && (isApproved.value || isAdmin.value)));

const hydrateForm = (biz: any, offerRows: any[]) => {
  if (!biz) return;
  form.name = biz.name || '';
  form.sector = biz.sector || 'Resort & Lưu trú';
  form.description = biz.description || '';
  form.logo_url = biz.logo_url || '';
  form.cover_url = biz.cover_url || '';
  form.gallery = Array.isArray(biz.gallery) ? [...biz.gallery] : [];
  form.address = biz.address || '';
  form.geo_lat = biz.geo_lat != null ? String(biz.geo_lat) : '';
  form.geo_lng = biz.geo_lng != null ? String(biz.geo_lng) : '';
  form.nearby_area = biz.nearby_area || '';
  form.contact_phone = biz.contact_phone || '';
  form.contact_email = biz.contact_email || '';
  form.website_url = biz.website_url || '';
  form.amenitiesText = Array.isArray(biz.amenities) ? biz.amenities.join(', ') : '';
  form.offerings = (offerRows || []).map((o) => ({
    name: o.name || '',
    description: o.description || '',
    price: Number(o.price || 0),
    unit: o.unit || 'đêm',
    image_url: o.image_url || '',
  }));
};

const loadStudio = async (slugOverride?: string) => {
  loading.value = true;
  try {
    const res = await $fetch<any>('/api/businesses/studio', {
      query: slugOverride || selectedSlug.value ? { slug: slugOverride || selectedSlug.value } : undefined,
    });
    businesses.value = res?.businesses || [];
    activeBiz.value = res?.activeBusiness || null;
    if (activeBiz.value?.slug) {
      selectedSlug.value = activeBiz.value.slug;
    }
    posts.value = res?.posts || [];
    reviews.value = res?.reviews || [];
    stats.value = res?.stats || null;
    hydrateForm(activeBiz.value, res?.offerings || []);
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không tải được dữ liệu Quản lý Page.');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadStudio();
});

const switchBusiness = async (slug: string) => {
  if (slug === selectedSlug.value) return;
  selectedSlug.value = slug;
  await loadStudio(slug);
};

const maxDailyView = computed(() => {
  const list = stats.value?.dailyViews || [];
  let m = 1;
  for (const d of list) if (d.views > m) m = d.views;
  return m;
});

const filteredPosts = computed(() => {
  if (postFilter.value === 'visible') return posts.value.filter((p) => p.is_published !== false);
  if (postFilter.value === 'hidden') return posts.value.filter((p) => p.is_published === false);
  return posts.value;
});

const getCatLabel = (key: string) => {
  const found = POST_CATEGORIES.find((c) => c.key === key);
  if (!found) return key;
  return locale.value === 'en' ? found.labelEn : found.label;
};

const formatVnd = (val: number | string) => {
  const num = Number(val || 0);
  if (!num) return 'Liên hệ báo giá';
  return `${new Intl.NumberFormat('vi-VN').format(num)}đ`;
};

// Upload 1 hoặc nhiều ảnh lên Supabase Storage (dùng cho Cover, Logo, Gallery, và Ảnh từng mục Bảng giá)
const uploadImageFile = async (file: File): Promise<string | null> => {
  if (!userId.value) return null;
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${userId.value}/page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const { error } = await supabase.storage.from('post-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  const { data: pub } = supabase.storage.from('post-images').getPublicUrl(path);
  return pub?.publicUrl || null;
};

// Lưu nhanh toàn bộ thay đổi Hồ sơ + Thư viện + Bảng giá tham khảo lên Server
const savePageChanges = async (customToast?: string) => {
  if (!activeBiz.value || !canEditApproved.value) return;
  if (!form.name.trim()) {
    push.error('Tên Trang doanh nghiệp không được để trống.');
    return;
  }
  saving.value = true;
  try {
    await $fetch(`/api/businesses/${activeBiz.value.slug}`, {
      method: 'PATCH',
      body: {
        name: form.name.trim(),
        sector: form.sector,
        description: form.description,
        logo_url: form.logo_url || null,
        cover_url: form.cover_url || null,
        gallery: form.gallery.filter(Boolean),
        address: form.address,
        geo_lat: form.geo_lat ? Number(form.geo_lat) : null,
        geo_lng: form.geo_lng ? Number(form.geo_lng) : null,
        nearby_area: form.nearby_area,
        contact_phone: form.contact_phone || null,
        contact_email: form.contact_email || null,
        website_url: form.website_url || null,
        amenities: form.amenitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        offerings: form.offerings,
      },
    });
    await loadStudio(activeBiz.value.slug);
    emit('updated');
    push.success(customToast || 'Đã lưu cập nhật Trang Doanh nghiệp & Bảng giá!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.message || 'Không thể lưu thay đổi.');
  } finally {
    saving.value = false;
  }
};

// Đổi Ảnh bìa hoặc Logo (hỗ trợ cả Kéo Thả & Bấm chọn, tự động lưu ngay như Facebook!)
const handleBrandAssetFiles = async (files: FileList | File[] | null | undefined, kind: 'cover' | 'logo') => {
  if (!canEditApproved.value) return;
  const file = Array.from(files || []).find((f) => f.type.startsWith('image/'));
  if (!file) return;
  uploadingKey.value = kind;
  draggingKey.value = null;
  try {
    const url = await uploadImageFile(file);
    if (url) {
      if (kind === 'cover') {
        form.cover_url = url;
        if (!form.gallery.includes(url)) form.gallery.unshift(url);
      } else {
        form.logo_url = url;
      }
      await savePageChanges(kind === 'cover' ? 'Đã cập nhật Ảnh bìa Page!' : 'Đã cập nhật Ảnh đại diện Page!');
    }
  } catch (err: any) {
    push.error(err?.message || 'Không tải được ảnh lên.');
  } finally {
    uploadingKey.value = null;
  }
};

// Tải nhiều ảnh vào Album Thư viện Page
const handleGalleryFiles = async (files: FileList | File[] | null | undefined) => {
  if (!canEditApproved.value) return;
  const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
  if (!list.length) return;
  uploadingKey.value = 'gallery';
  draggingKey.value = null;
  try {
    const added: string[] = [];
    for (const f of list) {
      const url = await uploadImageFile(f);
      if (url) added.push(url);
    }
    if (added.length) {
      form.gallery = [...form.gallery, ...added];
      if (!form.cover_url) form.cover_url = added[0]!;
      push.success(`Đã thêm ${added.length} ảnh vào Thư viện! Bấm "Lưu thông tin Page" để hoàn tất.`);
    }
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh thư viện.');
  } finally {
    uploadingKey.value = null;
  }
};

const removeGalleryPhoto = (idx: number) => {
  form.gallery.splice(idx, 1);
};

// Tải ảnh cho từng hạng mục Bảng giá tham khảo (Kéo thả hoặc bấm chọn)
const handleOfferImageFiles = async (files: FileList | File[] | null | undefined, idx: number) => {
  if (!canEditApproved.value) return;
  const file = Array.from(files || []).find((f) => f.type.startsWith('image/'));
  if (!file || !form.offerings[idx]) return;
  const key = `offer-${idx}`;
  uploadingKey.value = key;
  draggingKey.value = null;
  try {
    const url = await uploadImageFile(file);
    if (url && form.offerings[idx]) {
      form.offerings[idx]!.image_url = url;
      push.success('Đã gắn ảnh cho hạng mục bảng giá! Nhớ bấm "Lưu Bảng giá tham khảo".');
    }
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh hạng mục.');
  } finally {
    uploadingKey.value = null;
  }
};

const addOfferItem = () => {
  form.offerings.push({
    name: '',
    description: '',
    price: 0,
    unit: 'đêm',
    image_url: '',
  });
};

const moveOfferItem = (idx: number, dir: -1 | 1) => {
  const target = idx + dir;
  if (target < 0 || target >= form.offerings.length) return;
  const temp = form.offerings[idx]!;
  form.offerings[idx] = form.offerings[target]!;
  form.offerings[target] = temp;
};

const removeOfferItem = (idx: number) => {
  form.offerings.splice(idx, 1);
};

// Quản lý Bài đăng trực tiếp trong Page Manager
const togglePostVisibility = async (post: any) => {
  const nextVal = post.is_published === false;
  try {
    await $fetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      body: { is_published: nextVal },
    });
    post.is_published = nextVal;
    push.success(nextVal ? 'Đã hiển thị bài viết trên Page & Trang chủ!' : 'Đã ẩn bài viết.');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không đổi được trạng thái bài viết.');
  }
};

const deletePagePost = async (post: any) => {
  try {
    await $fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    posts.value = posts.value.filter((p) => p.id !== post.id);
    push.success('Đã xoá bài đăng khỏi Page!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá bài đăng.');
  }
};
</script>

<template>
  <div class="space-y-6">
    <!-- Loading -->
    <div
      v-if="loading"
      class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-12 text-center space-y-3">
      <UIcon name="i-svg-spinners-90-ring-with-bg" size="30" class="text-[#54713d] mx-auto" />
      <p class="text-sm font-bold text-neutral-500">Đang tải Trung tâm Quản lý Trang Doanh nghiệp...</p>
    </div>

    <!-- Tài khoản SME chưa đăng ký Hồ sơ hợp tác nào -->
    <div
      v-else-if="!activeBiz"
      class="rounded-[32px] bg-gradient-to-br from-[#233318] via-[#3f572c] to-[#54713d] text-white p-8 sm:p-10 shadow-lg space-y-4">
      <span class="inline-block px-3 py-1 rounded-full bg-white/15 text-[#fbe454] text-xs font-extrabold uppercase tracking-wider">
        Bắt đầu trên VINALENS
      </span>
      <h2 class="text-2xl sm:text-3xl font-black">Tạo Trang Doanh nghiệp (SME Page) đầu tiên của bạn</h2>
      <p class="text-sm text-white/85 max-w-2xl leading-relaxed">
        Sau khi gửi hồ sơ và được Admin duyệt hợp tác, bạn sẽ có toàn quyền quản lý Trang Doanh nghiệp như một Fanpage mạng xã hội: theo dõi biểu đồ lượt xem Page, cập nhật ảnh bìa, thư viện ảnh, ảnh &amp; bảng giá tham khảo và quản lý bài đăng.
      </p>
      <div class="pt-2">
        <NuxtLink
          :to="localePath('/business/onboarding')"
          class="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-sm font-black shadow-md transition">
          + Đăng ký Hồ sơ Doanh nghiệp ngay →
        </NuxtLink>
      </div>
    </div>

    <!-- GIAO DIỆN QUẢN LÝ PAGE KIỂU FACEBOOK BUSINESS SUITE -->
    <template v-else>
      <!-- Bộ chuyển Page nếu tài khoản quản lý nhiều hơn 1 cơ sở -->
      <div v-if="businesses.length > 1" class="flex flex-wrap items-center gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-neutral-500 mr-1">Chọn Page quản lý:</span>
        <button
          v-for="b in businesses"
          :key="b.id"
          type="button"
          @click="switchBusiness(b.slug)"
          :class="[
            'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition flex items-center gap-1.5',
            b.slug === activeBiz.slug
              ? 'bg-[#54713d] text-white shadow-sm'
              : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300',
          ]">
          <span>{{ b.name }}</span>
          <span
            class="w-2 h-2 rounded-full"
            :class="b.status === 'approved' ? 'bg-[#fbe454]' : 'bg-amber-400'"></span>
        </button>
      </div>

      <!-- KHỐI HEADER FANPAGE: ẢNH BÌA + AVATAR ĐÈ LÊN + NÚT HÀNH ĐỘNG & MENU TAB -->
      <section class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
        <!-- Ảnh bìa lớn hỗ trợ Kéo & Thả trực tiếp -->
        <div
          @dragenter.prevent="canEditApproved && (draggingKey = 'cover')"
          @dragover.prevent="canEditApproved && (draggingKey = 'cover')"
          @dragleave.prevent="draggingKey === 'cover' && (draggingKey = null)"
          @drop.prevent="(e) => handleBrandAssetFiles(e.dataTransfer?.files, 'cover')"
          class="relative h-48 sm:h-64 lg:h-72 bg-gradient-to-br from-[#1f2e16] via-[#3b5229] to-[#54713d] overflow-hidden">
          <img
            v-if="form.cover_url"
            :src="form.cover_url"
            :alt="form.name"
            class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent pointer-events-none" />

          <!-- Overlay khi kéo ảnh bìa vào -->
          <div
            v-if="draggingKey === 'cover'"
            class="absolute inset-0 bg-[#1c2b12]/80 backdrop-blur-xs flex items-center justify-center text-[#fbe454] font-black text-base pointer-events-none">
            ↓ Thả ảnh vào đây để đổi Ảnh bìa Page!
          </div>

          <!-- Nhãn trạng thái hợp tác góc trái trên -->
          <div class="absolute top-4 left-4 flex flex-wrap items-center gap-2">
            <span
              v-if="isApproved"
              class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-black shadow-md">
              ✓ ĐỐI TÁC ĐÃ DUYỆT HỢP TÁC
            </span>
            <span
              v-else
              class="px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-black shadow-md">
              ⏳ HỒ SƠ ĐANG CHỜ ADMIN DUYỆT
            </span>
            <span class="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-bold">
              👁 {{ stats?.totalViews || 0 }} lượt xem Page
            </span>
          </div>

          <!-- Nút đổi ảnh bìa kiểu Facebook góc phải dưới -->
          <label
            v-if="canEditApproved"
            class="absolute bottom-4 right-4 px-3.5 py-2 rounded-full bg-black/70 hover:bg-black/85 backdrop-blur-md text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg border border-white/15 transition">
            <span>{{ uploadingKey === 'cover' ? 'Đang tải...' : '📷 Chỉnh sửa ảnh bìa (Kéo thả)' }}</span>
            <input
              type="file"
              accept="image/*"
              class="sr-only"
              @change="(e) => handleBrandAssetFiles((e.target as HTMLInputElement).files, 'cover')" />
          </label>
        </div>

        <!-- Hàng thông tin Avatar + Tên Page + Cụm nút tác vụ -->
        <div class="px-5 sm:px-8 pb-4">
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div class="flex flex-col sm:flex-row sm:items-end gap-4">
              <!-- Avatar tròn có nút đổi Logo kéo-thả -->
              <div
                @dragenter.prevent="canEditApproved && (draggingKey = 'logo')"
                @dragover.prevent="canEditApproved && (draggingKey = 'logo')"
                @dragleave.prevent="draggingKey === 'logo' && (draggingKey = null)"
                @drop.prevent="(e) => handleBrandAssetFiles(e.dataTransfer?.files, 'logo')"
                class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white dark:border-neutral-900 bg-[#2d4020] shadow-xl flex-shrink-0 overflow-hidden group">
                <img
                  v-if="form.logo_url || form.cover_url"
                  :src="form.logo_url || form.cover_url"
                  :alt="form.name"
                  class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex items-center justify-center text-2xl font-black text-[#fbe454]">
                  {{ form.name.slice(0, 2).toUpperCase() }}
                </div>

                <label
                  v-if="canEditApproved"
                  title="Bấm hoặc kéo thả để đổi Ảnh đại diện Page"
                  class="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[11px] font-extrabold cursor-pointer transition">
                  <span>{{ uploadingKey === 'logo' ? '...' : '📷 Đổi Logo' }}</span>
                  <input
                    type="file"
                    accept="image/*"
                    class="sr-only"
                    @change="(e) => handleBrandAssetFiles((e.target as HTMLInputElement).files, 'logo')" />
                </label>
              </div>

              <div class="pb-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h1 class="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white leading-tight">
                    {{ activeBiz.name }}
                  </h1>
                  <span
                    v-if="isApproved"
                    title="Đã xác thực hợp tác B2B"
                    class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#54713d] text-[#fbe454] text-[11px] font-black">
                    ✓
                  </span>
                </div>
                <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 font-medium">
                  {{ activeBiz.sector }} · {{ activeBiz.address || activeBiz.province }}
                </p>
              </div>
            </div>

            <!-- Nút thao tác nhanh như Fanpage -->
            <div class="flex flex-wrap items-center gap-2 pb-1">
              <NuxtLink
                v-if="canEditApproved"
                :to="localePath(`/create?businessId=${activeBiz.id}&province=${encodeURIComponent(activeBiz.province)}`)"
                class="px-4 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold shadow-sm transition">
                + Đăng bài mới
              </NuxtLink>
              <button
                v-if="canEditApproved"
                type="button"
                @click="activeTab = 'offerings'"
                class="px-4 py-2.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold transition">
                🏷️ Sửa Bảng giá &amp; Ảnh
              </button>
              <NuxtLink
                :to="localePath(`/business/${activeBiz.slug}`)"
                class="px-4 py-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-extrabold text-neutral-800 dark:text-neutral-100 transition">
                👁 Xem Page như khách →
              </NuxtLink>
            </div>
          </div>

          <!-- Thông báo khoá chỉnh sửa nếu hồ sơ chưa được Admin duyệt -->
          <div
            v-if="!canEditApproved"
            class="mt-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300/60 dark:border-amber-800 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <strong>Hồ sơ hợp tác đang chờ Admin phê duyệt:</strong> Ngay sau khi được duyệt, toàn bộ quyền chỉnh sửa thông tin Page, tải ảnh Bảng giá tham khảo và đăng bài lên dòng chảy khám phá sẽ tự động mở khoá cho tài khoản của bạn.
          </div>

          <!-- Thanh Tab Quản trị Fanpage -->
          <div class="mt-5 pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              @click="activeTab = 'insights'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition',
                activeTab === 'insights'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              ]">
              📊 Tổng quan &amp; Lượt xem
            </button>
            <button
              type="button"
              @click="activeTab = 'posts'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition',
                activeTab === 'posts'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              ]">
              📝 Bài đăng Page ({{ posts.length }})
            </button>
            <button
              type="button"
              @click="activeTab = 'offerings'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition',
                activeTab === 'offerings'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              ]">
              🏷️ Bảng giá &amp; Ảnh dịch vụ ({{ form.offerings.length }})
            </button>
            <button
              type="button"
              @click="activeTab = 'about'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition',
                activeTab === 'about'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              ]">
              🏠 Chỉnh sửa Hồ sơ &amp; Thư viện ({{ form.gallery.length }})
            </button>
            <button
              type="button"
              @click="activeTab = 'reviews'"
              :class="[
                'px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition',
                activeTab === 'reviews'
                  ? 'bg-[#54713d] text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800',
              ]">
              ⭐ Đánh giá ({{ reviews.length }})
            </button>
          </div>
        </div>
      </section>

      <!-- =========================================================
           TAB 1: TỔNG QUAN & BIỂU ĐỒ LƯỢT XEM PAGE (INSIGHTS)
           ========================================================= -->
      <section v-if="activeTab === 'insights'" class="space-y-6">
        <!-- 4 Ô chỉ số chính -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <div class="rounded-[24px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 space-y-1 shadow-xs">
            <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Tổng lượt xem Page</div>
            <div class="text-3xl font-black text-neutral-900 dark:text-white">{{ stats?.totalViews || 0 }}</div>
            <div class="text-[11px] font-semibold text-[#54713d] dark:text-[#8fb573]">Tự động cộng khi khách mở Page</div>
          </div>

          <div class="rounded-[24px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 space-y-1 shadow-xs">
            <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Lượt xem 7 ngày qua</div>
            <div class="text-3xl font-black text-[#54713d] dark:text-[#fbe454]">+{{ stats?.views7d || 0 }}</div>
            <div class="text-[11px] font-semibold text-neutral-500">Khách tiếp cận hồ sơ tuần này</div>
          </div>

          <div class="rounded-[24px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 space-y-1 shadow-xs">
            <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Lượt bấm Liên hệ trực tiếp</div>
            <div class="text-3xl font-black text-neutral-900 dark:text-white">{{ stats?.contactClicks || 0 }}</div>
            <div class="text-[11px] font-semibold text-neutral-500">Bấm SĐT / Website đặt dịch vụ</div>
          </div>

          <div class="rounded-[24px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 space-y-1 shadow-xs">
            <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Lượt lưu bài &amp; Đánh giá</div>
            <div class="text-3xl font-black text-neutral-900 dark:text-white">
              {{ stats?.totalSaves || 0 }}
              <span v-if="stats?.ratingAvg" class="text-base font-extrabold text-amber-500 ml-1">★ {{ stats.ratingAvg }}</span>
            </div>
            <div class="text-[11px] font-semibold text-neutral-500">
              {{ stats?.publishedPosts || 0 }} bài đang hiển thị · {{ stats?.ratingCount || 0 }} nhận xét
            </div>
          </div>
        </div>

        <!-- Biểu đồ Lượt xem Page 7 ngày gần nhất + Hiệu quả bài đăng -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 space-y-5 shadow-xs">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="text-base sm:text-lg font-black text-neutral-900 dark:text-white">
                  Biểu đồ Lượt xem Page (7 ngày gần nhất)
                </h2>
                <p class="text-xs text-neutral-500">Theo dõi xu hướng du khách ghé xem thông tin &amp; bảng giá của cơ sở</p>
              </div>
              <span class="px-3 py-1 rounded-full bg-[#54713d]/10 dark:bg-[#fbe454]/15 text-[#54713d] dark:text-[#fbe454] text-xs font-extrabold">
                {{ stats?.views7d || 0 }} lượt / 7 ngày
              </span>
            </div>

            <div class="h-48 flex items-end justify-between gap-2 sm:gap-3 pt-6 px-1">
              <div
                v-for="day in stats?.dailyViews || []"
                :key="day.date"
                class="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span class="text-[11px] font-extrabold text-neutral-700 dark:text-neutral-200">{{ day.views }}</span>
                <div class="w-full max-w-[42px] bg-neutral-100 dark:bg-neutral-800 rounded-t-xl overflow-hidden flex items-end h-32">
                  <div
                    class="w-full rounded-t-xl bg-gradient-to-t from-[#3f572c] to-[#749b57] dark:from-[#54713d] dark:to-[#fbe454] transition-all duration-500"
                    :style="{ height: `${Math.max(10, Math.round((day.views / maxDailyView) * 100))}%` }"></div>
                </div>
                <span class="text-[11px] font-semibold text-neutral-500">{{ day.label }}</span>
              </div>
            </div>
          </div>

          <!-- Bài đăng nổi bật của Page -->
          <div class="lg:col-span-5 rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 space-y-4 shadow-xs">
            <div class="flex items-center justify-between">
              <h2 class="text-base sm:text-lg font-black text-neutral-900 dark:text-white">Bài đăng gần đây</h2>
              <button
                type="button"
                @click="activeTab = 'posts'"
                class="text-xs font-extrabold text-[#54713d] dark:text-[#fbe454] hover:underline">
                Xem tất cả →
              </button>
            </div>

            <div v-if="!posts.length" class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6 text-center space-y-2">
              <p class="text-xs text-neutral-500">Page chưa có bài ghim nào.</p>
              <NuxtLink
                v-if="canEditApproved"
                :to="localePath(`/create?businessId=${activeBiz.id}&province=${encodeURIComponent(activeBiz.province)}`)"
                class="inline-block px-4 py-2 rounded-full bg-[#54713d] text-white text-xs font-bold">
                + Đăng bài đầu tiên
              </NuxtLink>
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="p in posts.slice(0, 3)"
                :key="p.id"
                class="flex items-center gap-3 p-2.5 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70">
                <video
                  v-if="p.video_url && !((Array.isArray(p.images) && p.images[0]) || p.image_url)"
                  :src="p.video_url"
                  muted
                  playsinline
                  preload="metadata"
                  class="w-14 h-14 rounded-xl object-cover flex-shrink-0 bg-neutral-900" />
                <img
                  v-else
                  :src="(Array.isArray(p.images) && p.images[0]) || p.image_url"
                  :alt="p.title"
                  class="w-14 h-14 rounded-xl object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-700" />
                <div class="flex-1 min-w-0">
                  <div class="text-xs font-extrabold text-neutral-900 dark:text-white line-clamp-1">{{ p.title }}</div>
                  <div class="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-2">
                    <span>{{ p.is_published !== false ? '🟢 Đang hiển thị' : '⚪ Đã ẩn' }}</span>
                    <span>· ❤️ {{ p.saveCount || 0 }} lượt lưu</span>
                  </div>
                </div>
                <NuxtLink
                  v-if="canEditApproved"
                  :to="localePath(`/create?edit=${p.id}`)"
                  class="px-2.5 py-1 rounded-full bg-white dark:bg-neutral-900 text-[11px] font-bold shadow-2xs">
                  Sửa
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =========================================================
           TAB 2: QUẢN LÝ BÀI ĐĂNG TRÊN PAGE
           ========================================================= -->
      <section
        v-else-if="activeTab === 'posts'"
        class="rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 sm:p-7 space-y-5 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              @click="postFilter = 'all'"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition',
                postFilter === 'all' ? 'bg-[#54713d] text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300',
              ]">
              Tất cả ({{ posts.length }})
            </button>
            <button
              type="button"
              @click="postFilter = 'visible'"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition',
                postFilter === 'visible' ? 'bg-[#54713d] text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300',
              ]">
              Đang hiển thị ({{ posts.filter((p) => p.is_published !== false).length }})
            </button>
            <button
              type="button"
              @click="postFilter = 'hidden'"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition',
                postFilter === 'hidden' ? 'bg-[#54713d] text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300',
              ]">
              Đã ẩn ({{ posts.filter((p) => p.is_published === false).length }})
            </button>
          </div>

          <NuxtLink
            v-if="canEditApproved"
            :to="localePath(`/create?businessId=${activeBiz.id}&province=${encodeURIComponent(activeBiz.province)}`)"
            class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition">
            + Đăng bài ảnh / video ngắn mới
          </NuxtLink>
        </div>

        <div v-if="!filteredPosts.length" class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center text-sm text-neutral-500">
          Chưa có bài đăng nào trong mục này.
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article
            v-for="post in filteredPosts"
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
                      'px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase',
                      post.is_published !== false
                        ? 'bg-[#54713d]/15 text-[#54713d] dark:bg-[#54713d]/35 dark:text-[#fbe454]'
                        : 'bg-neutral-300/70 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300',
                    ]">
                    {{ post.is_published !== false ? 'Đang hiển thị' : 'Đã ẩn' }}
                  </span>
                  <span class="text-[11px] font-bold text-neutral-500">❤️ {{ post.saveCount || 0 }} lưu · {{ getCatLabel(post.category) }}</span>
                </div>
                <NuxtLink
                  :to="localePath(`/product/${post.slug}-VL${post.id}`)"
                  class="block text-sm font-extrabold text-neutral-900 dark:text-white line-clamp-2 hover:text-[#54713d]">
                  {{ post.title }}
                </NuxtLink>
                <p class="text-xs text-neutral-500 line-clamp-1">{{ post.description }}</p>
              </div>

              <div v-if="canEditApproved" class="flex flex-wrap items-center gap-1.5">
                <NuxtLink
                  :to="localePath(`/create?edit=${post.id}`)"
                  class="px-3 py-1 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-[11px] font-bold">
                  Sửa bài &amp; Ảnh
                </NuxtLink>
                <button
                  type="button"
                  @click="togglePostVisibility(post)"
                  class="px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold">
                  {{ post.is_published !== false ? 'Ẩn bài' : 'Hiện lại' }}
                </button>
                <button
                  type="button"
                  @click="deletePagePost(post)"
                  class="px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[11px] font-bold">
                  Xoá
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- =========================================================
           TAB 3: QUẢN LÝ BẢNG GIÁ THAM KHẢO & ẢNH TỪNG DỊCH VỤ / PHÒNG
           ========================================================= -->
      <section
        v-else-if="activeTab === 'offerings'"
        class="rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 sm:p-7 space-y-5 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg sm:text-xl font-black text-neutral-900 dark:text-white">
              Quản lý Bảng giá tham khảo &amp; Ảnh dịch vụ / phòng
            </h2>
            <p class="text-xs text-neutral-500 mt-0.5">
              Kéo &amp; thả ảnh minh hoạ cho từng loại phòng, món ăn hoặc gói tour. Nhập giá 0 nếu muốn hiển thị chữ "Liên hệ".
            </p>
          </div>
          <div v-if="canEditApproved" class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="addOfferItem"
              class="px-4 py-2 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-extrabold transition">
              + Thêm hạng mục mới
            </button>
            <button
              type="button"
              :disabled="saving"
              @click="savePageChanges('Đã lưu Bảng giá tham khảo & ảnh dịch vụ!')"
              class="px-5 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition">
              {{ saving ? 'Đang lưu...' : '💾 Lưu Bảng giá tham khảo' }}
            </button>
          </div>
        </div>

        <div v-if="!form.offerings.length" class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center space-y-3">
          <p class="text-sm font-bold text-neutral-700 dark:text-neutral-200">Chưa có hạng mục nào trong bảng giá tham khảo.</p>
          <button
            v-if="canEditApproved"
            type="button"
            @click="addOfferItem"
            class="px-5 py-2.5 rounded-full bg-[#54713d] text-white text-xs font-extrabold">
            + Tạo hạng mục đầu tiên
          </button>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="(off, idx) in form.offerings"
            :key="idx"
            class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.07] dark:border-white/10 p-4 flex flex-col sm:flex-row gap-4">
            <!-- Ô Kéo & Thả Ảnh riêng cho từng hạng mục bảng giá -->
            <div class="sm:w-36 flex-shrink-0 space-y-1.5">
              <label
                @dragenter.prevent="canEditApproved && (draggingKey = `offer-${idx}`)"
                @dragover.prevent="canEditApproved && (draggingKey = `offer-${idx}`)"
                @dragleave.prevent="draggingKey === `offer-${idx}` && (draggingKey = null)"
                @drop.prevent="(e) => handleOfferImageFiles(e.dataTransfer?.files, idx)"
                :class="[
                  'relative block w-full h-28 rounded-xl border-2 border-dashed overflow-hidden cursor-pointer transition bg-white dark:bg-neutral-900',
                  draggingKey === `offer-${idx}`
                    ? 'border-[#fbe454] ring-2 ring-[#fbe454]'
                    : 'border-neutral-300 dark:border-neutral-700 hover:border-[#54713d]',
                ]">
                <img v-if="off.image_url" :src="off.image_url" :alt="off.name || 'Ảnh dịch vụ'" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex flex-col items-center justify-center text-center p-2 text-[11px] font-bold text-neutral-500">
                  <span class="text-base mb-0.5">📷</span>
                  <span>Kéo thả ảnh món / phòng</span>
                </div>

                <div
                  v-if="uploadingKey === `offer-${idx}`"
                  class="absolute inset-0 bg-black/65 flex items-center justify-center text-white text-[11px] font-bold">
                  Đang tải...
                </div>

                <input
                  v-if="canEditApproved"
                  type="file"
                  accept="image/*"
                  class="sr-only"
                  @change="(e) => handleOfferImageFiles((e.target as HTMLInputElement).files, idx)" />
              </label>

              <button
                v-if="off.image_url && canEditApproved"
                type="button"
                @click="off.image_url = ''"
                class="w-full py-1 rounded-lg bg-neutral-200/80 dark:bg-neutral-700 text-[10px] font-bold text-neutral-700 dark:text-neutral-200 hover:opacity-85">
                Gỡ ảnh
              </button>
            </div>

            <!-- Thông tin chi tiết hạng mục -->
            <div class="flex-1 space-y-3">
              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div class="sm:col-span-5">
                  <label class="block text-[11px] font-bold text-neutral-500 mb-1">Tên phòng / đồ uống / dịch vụ *</label>
                  <input
                    v-model="off.name"
                    :disabled="!canEditApproved"
                    type="text"
                    placeholder="VD: Bungalow View Vườn / Cà phê muối"
                    class="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs font-bold outline-none focus:ring-2 focus:ring-[#54713d]" />
                </div>
                <div class="sm:col-span-4">
                  <label class="block text-[11px] font-bold text-neutral-500 mb-1">
                    Giá tham khảo ({{ formatVnd(off.price) }})
                  </label>
                  <input
                    v-model.number="off.price"
                    :disabled="!canEditApproved"
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="VD: 850000"
                    class="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs font-bold outline-none focus:ring-2 focus:ring-[#54713d]" />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-[11px] font-bold text-neutral-500 mb-1">Đơn vị tính</label>
                  <input
                    v-model="off.unit"
                    :disabled="!canEditApproved"
                    type="text"
                    placeholder="đêm / ly / khách"
                    class="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
                </div>
              </div>

              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  v-model="off.description"
                  :disabled="!canEditApproved"
                  type="text"
                  placeholder="Mô tả ngắn (VD: Đã bao gồm ăn sáng buffet cho 2 khách, ban công hướng núi...)"
                  class="flex-1 h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />

                <div v-if="canEditApproved" class="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    @click="moveOfferItem(idx, -1)"
                    :disabled="idx === 0"
                    title="Đưa lên trên"
                    class="w-9 h-9 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 disabled:opacity-35 text-xs font-black">
                    ↑
                  </button>
                  <button
                    type="button"
                    @click="moveOfferItem(idx, 1)"
                    :disabled="idx === form.offerings.length - 1"
                    title="Đưa xuống dưới"
                    class="w-9 h-9 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 disabled:opacity-35 text-xs font-black">
                    ↓
                  </button>
                  <button
                    type="button"
                    @click="removeOfferItem(idx)"
                    class="px-3 h-9 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950/70 dark:text-red-300 text-xs font-extrabold">
                    Xoá
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =========================================================
           TAB 4: CHỈNH SỬA HỒ SƠ PAGE & THƯ VIỆN ẢNH (GALLERY)
           ========================================================= -->
      <section
        v-else-if="activeTab === 'about'"
        class="rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 sm:p-7 space-y-6 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg sm:text-xl font-black text-neutral-900 dark:text-white">
              Thông tin giới thiệu &amp; Thư viện ảnh Page
            </h2>
            <p class="text-xs text-neutral-500 mt-0.5">
              Cập nhật câu chuyện thương hiệu, địa chỉ, thông tin liên hệ trực tiếp và bộ ảnh không gian hiển thị trên Page.
            </p>
          </div>
          <button
            v-if="canEditApproved"
            type="button"
            :disabled="saving"
            @click="savePageChanges('Đã lưu thông tin Hồ sơ & Thư viện ảnh Page!')"
            class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition">
            {{ saving ? 'Đang lưu...' : '💾 Lưu thông tin Page' }}
          </button>
        </div>

        <!-- Khối Thư viện ảnh không gian (Kéo & Thả nhiều ảnh) -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <label class="text-xs font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
              Album Ảnh không gian Page ({{ form.gallery.length }} ảnh)
            </label>
          </div>

          <label
            v-if="canEditApproved"
            @dragenter.prevent="draggingKey = 'gallery'"
            @dragover.prevent="draggingKey = 'gallery'"
            @dragleave.prevent="draggingKey === 'gallery' && (draggingKey = null)"
            @drop.prevent="(e) => handleGalleryFiles(e.dataTransfer?.files)"
            :class="[
              'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 cursor-pointer text-center transition',
              draggingKey === 'gallery'
                ? 'border-[#fbe454] bg-[#fbe454]/15'
                : 'border-neutral-300 dark:border-neutral-700 hover:border-[#54713d]',
            ]">
            <input
              type="file"
              accept="image/*"
              multiple
              class="sr-only"
              @change="(e) => handleGalleryFiles((e.target as HTMLInputElement).files)" />
            <span class="text-xs sm:text-sm font-extrabold text-neutral-900 dark:text-white">
              {{ uploadingKey === 'gallery' ? 'Đang tải ảnh lên album...' : '📷 Kéo & thả nhiều ảnh không gian vào đây (hoặc bấm chọn)' }}
            </span>
            <span class="text-[11px] text-neutral-500 mt-0.5">Ảnh trong album sẽ hiển thị ở phần giới thiệu Page của doanh nghiệp</span>
          </label>

          <div v-if="form.gallery.length" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
            <div
              v-for="(gUrl, gIdx) in form.gallery"
              :key="gUrl + gIdx"
              class="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-black/10">
              <img :src="gUrl" alt="Gallery" class="w-full h-full object-cover" />
              <span
                v-if="gUrl === form.cover_url"
                class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] text-[10px] font-black">
                Ảnh bìa
              </span>
              <div
                v-if="canEditApproved"
                class="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between gap-1 opacity-0 group-hover:opacity-100 transition">
                <button
                  type="button"
                  @click="form.cover_url = gUrl"
                  class="px-2 py-0.5 rounded-md bg-white/90 text-neutral-900 text-[10px] font-extrabold">
                  Đặt làm bìa
                </button>
                <button
                  type="button"
                  @click="removeGalleryPhoto(gIdx)"
                  class="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-extrabold">
                  Xoá
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Form chi tiết thông tin doanh nghiệp -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-200 dark:border-neutral-800">
          <div>
            <label class="block text-xs font-bold mb-1">Tên Trang Doanh nghiệp *</label>
            <input
              v-model="form.name"
              :disabled="!canEditApproved"
              type="text"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm font-bold outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Loại hình kinh doanh</label>
            <select
              v-model="form.sector"
              :disabled="!canEditApproved"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm font-bold outline-none focus:ring-2 focus:ring-[#54713d]">
              <option value="Resort & Lưu trú">Resort &amp; Lưu trú</option>
              <option value="Làng nghề & Thủ công">Làng nghề &amp; Thủ công</option>
              <option value="Tour & Trải nghiệm">Tour &amp; Trải nghiệm</option>
              <option value="Văn hoá & Đặc sản">Văn hoá &amp; Đặc sản</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold mb-1">Bài giới thiệu chi tiết trên Page</label>
          <textarea
            v-model="form.description"
            :disabled="!canEditApproved"
            rows="4"
            placeholder="Giới thiệu không gian, điểm đặc sắc, chứng nhận, trải nghiệm bản địa..."
            class="w-full p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]"></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1">Địa chỉ cơ sở</label>
            <input
              v-model="form.address"
              :disabled="!canEditApproved"
              type="text"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Vĩ độ (Bản đồ 3D)</label>
            <input
              v-model="form.geo_lat"
              :disabled="!canEditApproved"
              type="text"
              placeholder="VD: 20.2145"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Kinh độ (Bản đồ 3D)</label>
            <input
              v-model="form.geo_lng"
              :disabled="!canEditApproved"
              type="text"
              placeholder="VD: 105.9362"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1">Số điện thoại / Zalo nhận khách</label>
            <input
              v-model="form.contact_phone"
              :disabled="!canEditApproved"
              type="text"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Email liên hệ</label>
            <input
              v-model="form.contact_email"
              :disabled="!canEditApproved"
              type="email"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Website / Link Booking / Tripadvisor</label>
            <input
              v-model="form.website_url"
              :disabled="!canEditApproved"
              type="url"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1">Vị trí &amp; Điểm tham quan lân cận</label>
            <input
              v-model="form.nearby_area"
              :disabled="!canEditApproved"
              type="text"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Tiện ích nổi bật (ngăn cách bằng dấu phẩy)</label>
            <input
              v-model="form.amenitiesText"
              :disabled="!canEditApproved"
              type="text"
              placeholder="Hồ bơi ngoài trời, Bữa sáng miễn phí, Chỗ đỗ xe..."
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
          </div>
        </div>

        <div v-if="canEditApproved" class="flex justify-end pt-2">
          <button
            type="button"
            :disabled="saving"
            @click="savePageChanges('Đã lưu toàn bộ thông tin Page!')"
            class="px-6 py-3 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-md transition">
            {{ saving ? 'Đang lưu...' : '💾 Lưu toàn bộ thay đổi Hồ sơ Page' }}
          </button>
        </div>
      </section>

      <!-- =========================================================
           TAB 5: ĐÁNH GIÁ CỦA DU KHÁCH TRÊN PAGE
           ========================================================= -->
      <section
        v-else-if="activeTab === 'reviews'"
        class="rounded-[28px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 sm:p-7 space-y-5 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg sm:text-xl font-black text-neutral-900 dark:text-white">Đánh giá thực tế từ Du khách</h2>
            <p class="text-xs text-neutral-500">Các nhận xét do khách du lịch để lại trên Page công khai của bạn</p>
          </div>
          <div v-if="stats?.ratingAvg" class="px-4 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-sm font-black">
            ★ {{ stats.ratingAvg }} / 5 ({{ stats.ratingCount }} đánh giá)
          </div>
        </div>

        <div v-if="!reviews.length" class="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center text-sm text-neutral-500">
          Chưa có đánh giá nào từ du khách trên Page này.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="rv in reviews"
            :key="rv.id"
            class="p-4 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-neutral-900 dark:text-white">{{ rv.author_name || 'Du khách VINALENS' }}</span>
              <span class="text-xs font-black text-amber-500">{{ '★'.repeat(Number(rv.rating || 5)) }}</span>
            </div>
            <p class="text-xs sm:text-sm text-neutral-700 dark:text-neutral-200">{{ rv.comment }}</p>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
