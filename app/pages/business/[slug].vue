<!--app/pages/business/[slug].vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { slugifyVi } from '~/data/vietnamRegions';
import { useAccountRole } from '~/composables/useAccountRole';
import { localizeSector } from '~/utils/localeFormat';

const route = useRoute();
const localePath = useLocalePath();
const { locale, t } = useI18n();
const { userId } = useAccountRole();

const slug = computed(() => route.params.slug?.toString() || '');
const { data, refresh, error: loadError } = await useFetch<any>(() => `/api/businesses/${slug.value}`);

const business = computed(() => data.value?.business || null);
const offerings = computed<any[]>(() => data.value?.offerings || []);
const reviews = computed<any[]>(() => data.value?.reviews || []);
const linkedPosts = computed<any[]>(() => data.value?.posts || []);
const ratingAvg = computed<number | null>(() => data.value?.ratingAvg ?? null);
const ratingCount = computed<number>(() => data.value?.ratingCount ?? 0);
const isOwner = computed<boolean>(() => Boolean(data.value?.isOwner));
const isPendingOwner = computed<boolean>(() => Boolean(data.value?.isPendingOwner));
const viewerIsAdmin = computed<boolean>(() => Boolean(data.value?.viewerIsAdmin));
const canManage = computed<boolean>(() => Boolean(data.value?.canManage));
const adminConsoleOpen = useState<boolean>('vinalens_admin_console_open', () => false);
const liveViewCount = ref<number>(0);

const deleteThisBusiness = async () => {
  if (!business.value) return;
  if (!confirm(`Xoá vĩnh viễn Page "${business.value.name}" khỏi hệ thống?`)) return;
  try {
    await $fetch(`/api/businesses/${slug.value}`, { method: 'DELETE' });
    push.success(`Đã xoá Page "${business.value.name}"!`);
    await navigateTo(localePath('/business'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá Page doanh nghiệp.');
  }
};

const deleteReview = async (revId: number) => {
  if (!confirm('Xoá nhận xét này?')) return;
  try {
    await $fetch(`/api/businesses/${slug.value}/reviews`, {
      method: 'DELETE',
      query: { id: revId },
    });
    await refresh();
    push.success('Đã xoá đánh giá!');
  } catch (err: any) {
    push.error(err?.data?.statusMessage || 'Không thể xoá đánh giá.');
  }
};

watch(
  () => business.value?.view_count,
  (v) => {
    if (typeof v === 'number') liveViewCount.value = v;
  },
  { immediate: true }
);

useHead(() => ({
  title: business.value ? `${business.value.name} — VINALENS` : t('business.not_found'),
}));

// Gallery Traveloka-style: ghép ảnh bìa + gallery + ảnh từ bài đăng thuộc doanh nghiệp
const galleryImages = computed<string[]>(() => {
  const list: string[] = [];
  if (business.value?.cover_url) list.push(business.value.cover_url);
  if (Array.isArray(business.value?.gallery)) {
    for (const g of business.value.gallery) if (g && !list.includes(g)) list.push(g);
  }
  for (const p of linkedPosts.value) {
    const imgs = Array.isArray(p.images) && p.images.length ? p.images : [p.image_url];
    for (const u of imgs) if (u && !list.includes(u)) list.push(u);
  }
  return list.slice(0, 8);
});

const activeLightbox = ref<string | null>(null);
const activeProfileTab = ref<'created' | 'info'>('created');
const isFollowing = ref(false);

onMounted(async () => {
  try {
    const raw = localStorage.getItem('vinalens-followed-businesses');
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) isFollowing.value = list.includes(slug.value);
    }
  } catch {}

  if (route.query.edit === '1' && canManage.value) {
    openEditor();
  }

  // Ghi nhận lượt xem Page thật (mỗi phiên trình duyệt tính 1 lần cho mỗi Page để chống spam F5)
  if (business.value?.id && business.value?.status === 'approved' && !isOwner.value) {
    const seenKey = `vl-viewed-biz-${business.value.id}`;
    try {
      if (!sessionStorage.getItem(seenKey)) {
        sessionStorage.setItem(seenKey, '1');
        const { data: newViews } = await supabase.rpc('record_business_page_view', {
          p_business_id: business.value.id,
        });
        if (typeof newViews === 'number' && newViews > 0) {
          liveViewCount.value = newViews;
        }
      }
    } catch {}
  }
});

const trackContactClick = () => {
  if (!business.value?.id || isOwner.value) return;
  supabase.rpc('record_business_contact_click', { p_business_id: business.value.id }).catch(() => {});
};

const toggleFollow = () => {
  isFollowing.value = !isFollowing.value;
  try {
    const raw = localStorage.getItem('vinalens-followed-businesses');
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = isFollowing.value
      ? Array.from(new Set([...list, slug.value]))
      : list.filter((x) => x !== slug.value);
    localStorage.setItem('vinalens-followed-businesses', JSON.stringify(next));
  } catch {}
  push.success(isFollowing.value ? t('profile.followed_toast') : t('profile.unfollowed_toast'));
};

const shareProfile = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    push.success(t('profile.share_copied'));
  } catch {}
};

const asProductCards = computed(() => {
  return linkedPosts.value.map((p: any) => {
    const imgs = (Array.isArray(p.images) && p.images.length ? p.images : [p.image_url]).filter(Boolean);
    return {
      databaseId: p.id,
      slug: p.slug,
      sku: `VL${p.id}`,
      name: p.title,
      desc: p.description,
      province: p.province || p.location || business.value?.province,
      location: p.location || business.value?.province,
      author: business.value?.name || p.author_name,
      businessSlug: business.value?.slug,
      businessName: business.value?.name,
      businessLogo: business.value?.logo_url,
      imageEffect: p.image_effect || 'none',
      videoUrl: p.video_url || null,
      userId: p.user_id || null,
      image: { sourceUrl: imgs[0] || '' },
      images: imgs,
    };
  });
});

const supabase = useSupabaseClient<any>();
const uploadingAsset = ref<'cover' | 'logo' | null>(null);
const draggingAsset = ref<'cover' | 'logo' | null>(null);

const uploadPageImageFile = async (file: File | undefined, kind: 'cover' | 'logo') => {
  if (!file || !userId.value) return;
  uploadingAsset.value = kind;
  try {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId.value}/biz-${kind}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('post-images').upload(path, file);
    if (upErr) throw upErr;
    const { data: pub } = supabase.storage.from('post-images').getPublicUrl(path);
    if (pub?.publicUrl) {
      if (kind === 'cover') editForm.cover_url = pub.publicUrl;
      else editForm.logo_url = pub.publicUrl;
      push.success('Đã tải ảnh lên! Bấm "Lưu thay đổi hồ sơ" để áp dụng.');
    }
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh lên.');
  } finally {
    uploadingAsset.value = null;
  }
};

const uploadPageImage = async (e: Event, kind: 'cover' | 'logo') => {
  const input = e.target as HTMLInputElement;
  await uploadPageImageFile(input.files?.[0], kind);
  input.value = '';
};

const dropPageImage = async (e: DragEvent, kind: 'cover' | 'logo') => {
  draggingAsset.value = null;
  const file = e.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) {
    await uploadPageImageFile(file, kind);
  }
};

const uploadingOfferIdx = ref<number | null>(null);
const draggingOfferIdx = ref<number | null>(null);

const uploadOfferImageFile = async (file: File | undefined, idx: number) => {
  if (!file || !userId.value || !editForm.offerings[idx]) return;
  uploadingOfferIdx.value = idx;
  draggingOfferIdx.value = null;
  try {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId.value}/biz-offer-${Date.now()}-${idx}.${ext}`;
    const { error: upErr } = await supabase.storage.from('post-images').upload(path, file);
    if (upErr) throw upErr;
    const { data: pub } = supabase.storage.from('post-images').getPublicUrl(path);
    if (pub?.publicUrl && editForm.offerings[idx]) {
      editForm.offerings[idx]!.image_url = pub.publicUrl;
      push.success('Đã gắn ảnh cho mục bảng giá! Bấm "Lưu thay đổi hồ sơ" để áp dụng.');
    }
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh mục bảng giá.');
  } finally {
    uploadingOfferIdx.value = null;
  }
};

// Chỉnh sửa hồ sơ cho chủ doanh nghiệp / admin
const editing = ref(false);
const savingProfile = ref(false);
const editForm = reactive({
  name: '',
  sector: '',
  description: '',
  logo_url: '',
  cover_url: '',
  address: '',
  geo_lat: '',
  geo_lng: '',
  nearby_area: '',
  contact_phone: '',
  contact_email: '',
  website_url: '',
  amenitiesText: '',
  offerings: [] as Array<{ name: string; description: string; price: number; unit: string; image_url: string }>,
});

const openEditor = () => {
  if (!business.value) return;
  editForm.name = business.value.name || '';
  editForm.sector = business.value.sector || 'Resort & Lưu trú';
  editForm.description = business.value.description || '';
  editForm.logo_url = business.value.logo_url || '';
  editForm.cover_url = business.value.cover_url || '';
  editForm.address = business.value.address || '';
  editForm.geo_lat = business.value.geo_lat != null ? String(business.value.geo_lat) : '';
  editForm.geo_lng = business.value.geo_lng != null ? String(business.value.geo_lng) : '';
  editForm.nearby_area = business.value.nearby_area || '';
  editForm.contact_phone = business.value.contact_phone || '';
  editForm.contact_email = business.value.contact_email || '';
  editForm.website_url = business.value.website_url || '';
  editForm.amenitiesText = Array.isArray(business.value.amenities) ? business.value.amenities.join(', ') : '';
  editForm.offerings = offerings.value.map((o) => ({
    name: o.name || '',
    description: o.description || '',
    price: Number(o.price || 0),
    unit: o.unit || 'gói',
    image_url: o.image_url || '',
  }));
  editing.value = true;
};

const addOfferRow = () => {
  editForm.offerings.push({ name: '', description: '', price: 0, unit: 'gói', image_url: '' });
};

const removeOfferRow = (idx: number) => {
  editForm.offerings.splice(idx, 1);
};

const saveProfile = async () => {
  savingProfile.value = true;
  try {
    await $fetch(`/api/businesses/${slug.value}`, {
      method: 'PATCH',
      body: {
        name: editForm.name.trim(),
        sector: editForm.sector,
        description: editForm.description,
        logo_url: editForm.logo_url || null,
        cover_url: editForm.cover_url || null,
        address: editForm.address,
        geo_lat: editForm.geo_lat ? Number(editForm.geo_lat) : null,
        geo_lng: editForm.geo_lng ? Number(editForm.geo_lng) : null,
        nearby_area: editForm.nearby_area,
        contact_phone: editForm.contact_phone || null,
        contact_email: editForm.contact_email || null,
        website_url: editForm.website_url || null,
        amenities: editForm.amenitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        offerings: editForm.offerings,
      },
    });
    await refresh();
    editing.value = false;
    push.success(t('business.saved_toast'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.statusMessage || 'Không thể lưu hồ sơ.');
  } finally {
    savingProfile.value = false;
  }
};

// Đánh giá từ khách đã đăng nhập
const reviewRating = ref(5);
const reviewComment = ref('');
const submittingReview = ref(false);

const submitReview = async () => {
  if (!userId.value) {
    await navigateTo(localePath('/login'));
    return;
  }
  if (!reviewComment.value.trim()) {
    push.error('Vui lòng nhập nội dung đánh giá.');
    return;
  }
  submittingReview.value = true;
  try {
    await $fetch(`/api/businesses/${slug.value}/reviews`, {
      method: 'POST',
      body: { rating: reviewRating.value, comment: reviewComment.value.trim() },
    });
    reviewComment.value = '';
    await refresh();
    push.success(t('business.review_sent'));
  } catch (err: any) {
    push.error(err?.data?.statusMessage || err?.statusMessage || 'Không thể gửi đánh giá.');
  } finally {
    submittingReview.value = false;
  }
};

const formatPrice = (val: number | string) => {
  const num = Number(val || 0);
  if (!num) return t('general.contact_for_price');
  if (locale.value === 'en') return `${new Intl.NumberFormat('en-US').format(num)} VND`;
  return `${new Intl.NumberFormat('vi-VN').format(num)}đ`;
};
</script>

<template>
  <div v-if="loadError || !business" class="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
    <h1 class="text-2xl font-bold">{{ $t('business.not_found') }}</h1>
    <NuxtLink :to="localePath('/business')" class="inline-block px-5 py-2.5 rounded-full bg-[#54713d] text-white text-sm font-bold">
      ← {{ $t('business.directory_title') }}
    </NuxtLink>
  </div>

  <div v-else class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-5 lg:px-8 pt-4 pb-16">
    <div class="max-w-7xl mx-auto space-y-6">
      <!-- Top bar: Back / Directory + Share + Owner Actions -->
      <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
        <div class="flex items-center justify-between gap-2">
          <NuxtLink
            :to="localePath('/business')"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/10 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
            ← {{ $t('business.directory_title') }}
          </NuxtLink>
          <button
            type="button"
            @click="shareProfile"
            :title="$t('profile.share')"
            class="sm:hidden w-9 h-9 rounded-full bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/10 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
            <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span
            v-if="isPendingOwner"
            class="px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-[11px] sm:text-xs font-extrabold">
            ⏳ Hồ sơ đang chờ Admin duyệt hợp tác
          </span>
          <div v-if="canManage" class="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span
              :class="[
                'px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] font-extrabold',
                isOwner
                  ? 'bg-[#fbe454] text-[#1c2b12]'
                  : 'bg-[#1c2b12] text-[#fbe454]',
              ]">
              {{ isOwner ? '✓ Chủ sở hữu Page đã duyệt' : '⚡ Quyền Admin hỗ trợ' }}
            </span>
            <NuxtLink
              v-if="isOwner"
              :to="localePath(`/settings?slug=${business.slug}&tab=insights`)"
              class="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-[11px] sm:text-xs font-extrabold shadow-xs transition">
              📊 Quản lý Page &amp; Lượt xem
            </NuxtLink>
            <button
              type="button"
              @click="editing ? (editing = false) : openEditor()"
              class="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] sm:text-xs font-extrabold transition">
              {{ editing ? $t('business.close_editor') : '✎ Sửa nhanh Page & Bảng giá' }}
            </button>
            <NuxtLink
              :to="localePath(`/create?businessId=${business.id}&province=${encodeURIComponent(business.province)}`)"
              class="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-[11px] sm:text-xs font-extrabold transition">
              + {{ $t('business.publish_from_profile') }}
            </NuxtLink>
            <button
              v-if="viewerIsAdmin"
              type="button"
              @click="adminConsoleOpen = true"
              class="px-3 py-1.5 sm:py-2 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-[11px] sm:text-xs font-extrabold transition">
              👑 Trao quyền
            </button>
            <button
              v-if="viewerIsAdmin"
              type="button"
              @click="deleteThisBusiness"
              class="px-3 py-1.5 sm:py-2 rounded-full bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950/70 dark:text-red-300 text-[11px] sm:text-xs font-extrabold transition">
              🗑 Xoá Page
            </button>
          </div>
          <button
            type="button"
            @click="shareProfile"
            :title="$t('profile.share')"
            class="hidden sm:flex w-9 h-9 rounded-full bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/10 items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
            <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Khung chỉnh sửa hồ sơ cho chủ doanh nghiệp -->
      <section v-if="editing && canManage" class="rounded-[28px] bg-white dark:bg-[#181818] border border-[#54713d] p-5 sm:p-7 space-y-5 shadow-md">
        <h2 class="text-lg font-extrabold text-neutral-900 dark:text-white">{{ $t('business.edit_profile') }}</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1">{{ $t('business.field_name') }}</label>
            <input v-model="editForm.name" type="text" class="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">{{ $t('business.field_sector') }}</label>
            <select v-model="editForm.sector" class="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none">
              <option value="Resort & Lưu trú">{{ localizeSector('Resort & Lưu trú', locale) }}</option>
              <option value="Làng nghề & Thủ công">{{ localizeSector('Làng nghề & Thủ công', locale) }}</option>
              <option value="Tour & Trải nghiệm">{{ localizeSector('Tour & Trải nghiệm', locale) }}</option>
              <option value="Văn hoá & Đặc sản">{{ localizeSector('Văn hoá & Đặc sản', locale) }}</option>
            </select>
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs font-bold">{{ $t('business.field_cover_url') }}</label>
            <label
              @dragenter.prevent="draggingAsset = 'cover'"
              @dragover.prevent="draggingAsset = 'cover'"
              @dragleave.prevent="draggingAsset = null"
              @drop.prevent="(e) => dropPageImage(e, 'cover')"
              :class="[
                'flex items-center gap-3 p-3 rounded-xl border-2 border-dashed cursor-pointer transition',
                draggingAsset === 'cover'
                  ? 'border-[#fbe454] bg-[#fbe454]/15'
                  : 'border-neutral-300 dark:border-neutral-700 hover:border-[#54713d]',
              ]">
              <img
                v-if="editForm.cover_url"
                :src="editForm.cover_url"
                alt="Cover"
                class="w-14 h-12 rounded-lg object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-800" />
              <div class="flex-1 min-w-0">
                <div class="text-xs font-extrabold text-neutral-900 dark:text-white">
                  {{ uploadingAsset === 'cover' ? 'Đang tải ảnh bìa...' : 'Kéo & thả ảnh bìa vào đây (hoặc bấm chọn)' }}
                </div>
                <div class="text-[11px] text-neutral-500 truncate">{{ editForm.cover_url || 'Chưa có ảnh bìa' }}</div>
              </div>
              <input type="file" accept="image/*" class="sr-only" @change="(e) => uploadPageImage(e, 'cover')" />
            </label>
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs font-bold">{{ $t('business.field_logo_url') }}</label>
            <label
              @dragenter.prevent="draggingAsset = 'logo'"
              @dragover.prevent="draggingAsset = 'logo'"
              @dragleave.prevent="draggingAsset = null"
              @drop.prevent="(e) => dropPageImage(e, 'logo')"
              :class="[
                'flex items-center gap-3 p-3 rounded-xl border-2 border-dashed cursor-pointer transition',
                draggingAsset === 'logo'
                  ? 'border-[#fbe454] bg-[#fbe454]/15'
                  : 'border-neutral-300 dark:border-neutral-700 hover:border-[#54713d]',
              ]">
              <img
                v-if="editForm.logo_url"
                :src="editForm.logo_url"
                alt="Logo"
                class="w-12 h-12 rounded-full object-cover flex-shrink-0 bg-neutral-200 dark:bg-neutral-800" />
              <div class="flex-1 min-w-0">
                <div class="text-xs font-extrabold text-neutral-900 dark:text-white">
                  {{ uploadingAsset === 'logo' ? 'Đang tải Logo...' : 'Kéo & thả Logo vào đây (hoặc bấm chọn)' }}
                </div>
                <div class="text-[11px] text-neutral-500 truncate">{{ editForm.logo_url || 'Chưa có Logo' }}</div>
              </div>
              <input type="file" accept="image/*" class="sr-only" @change="(e) => uploadPageImage(e, 'logo')" />
            </label>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold mb-1">{{ $t('business.field_intro') }}</label>
          <textarea v-model="editForm.description" rows="3" class="w-full p-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none"></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input v-model="editForm.address" type="text" :placeholder="$t('business.field_address')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.geo_lat" type="text" :placeholder="$t('business.field_lat')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.geo_lng" type="text" :placeholder="$t('business.field_lng')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input v-model="editForm.contact_phone" type="text" :placeholder="$t('business.field_phone')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.contact_email" type="email" :placeholder="$t('business.field_email')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.website_url" type="url" :placeholder="$t('business.field_website')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input v-model="editForm.nearby_area" type="text" :placeholder="$t('business.field_nearby')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.amenitiesText" type="text" :placeholder="$t('business.field_amenities_ph')" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
        </div>

        <div class="space-y-2.5 pt-2 border-t border-black/10 dark:border-white/10">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold uppercase text-[#54713d] dark:text-[#fbe454]">{{ $t('business.section_offerings') }} (Kéo &amp; thả ảnh từng mục)</span>
            <button type="button" @click="addOfferRow" class="px-3 py-1 rounded-full bg-[#54713d]/15 text-[#54713d] dark:text-[#fbe454] text-xs font-bold">
              {{ $t('business.add_service') }}
            </button>
          </div>
          <div
            v-for="(off, idx) in editForm.offerings"
            :key="idx"
            class="flex flex-col sm:flex-row gap-3 p-3 rounded-xl bg-[#f7f6f1] dark:bg-neutral-800/60 border border-black/[0.05] dark:border-white/10">
            <!-- Ô kéo thả ảnh của từng hạng mục bảng giá -->
            <label
              @dragenter.prevent="draggingOfferIdx = idx"
              @dragover.prevent="draggingOfferIdx = idx"
              @dragleave.prevent="draggingOfferIdx === idx && (draggingOfferIdx = null)"
              @drop.prevent="(e) => uploadOfferImageFile(e.dataTransfer?.files?.[0], idx)"
              :class="[
                'relative sm:w-24 h-20 rounded-lg border-2 border-dashed overflow-hidden flex items-center justify-center cursor-pointer flex-shrink-0 bg-white dark:bg-neutral-900 transition',
                draggingOfferIdx === idx ? 'border-[#fbe454]' : 'border-neutral-300 dark:border-neutral-700 hover:border-[#54713d]',
              ]">
              <img v-if="off.image_url" :src="off.image_url" :alt="off.name" class="w-full h-full object-cover" />
              <span v-else class="text-[10px] font-bold text-neutral-500 text-center px-1">📷 Kéo thả ảnh</span>
              <span
                v-if="uploadingOfferIdx === idx"
                class="absolute inset-0 bg-black/65 text-white text-[10px] font-bold flex items-center justify-center">
                ...
              </span>
              <input
                type="file"
                accept="image/*"
                class="sr-only"
                @change="(e) => uploadOfferImageFile((e.target as HTMLInputElement).files?.[0], idx)" />
            </label>

            <div class="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input v-model="off.name" type="text" :placeholder="$t('business.offer_name_ph')" class="sm:col-span-3 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs font-bold outline-none" />
              <input v-model.number="off.price" type="number" :placeholder="$t('business.offer_price_ph')" class="sm:col-span-2 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
              <input v-model="off.unit" type="text" :placeholder="$t('business.offer_unit_ph')" class="sm:col-span-2 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
              <input v-model="off.description" type="text" :placeholder="$t('business.offer_desc_ph')" class="sm:col-span-4 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
              <button type="button" @click="removeOfferRow(idx)" class="sm:col-span-1 h-9 rounded-lg bg-red-100 text-red-700 text-xs font-bold">✕</button>
            </div>
          </div>
        </div>

        <button
          type="button"
          :disabled="savingProfile"
          @click="saveProfile"
          class="px-6 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-extrabold">
          {{ savingProfile ? $t('general.loading') : $t('business.save_changes') }}
        </button>
      </section>

      <!-- PINTEREST-STYLE BRAND PROFILE HEADER -->
      <header class="flex flex-col items-center text-center max-w-2xl mx-auto pt-1 pb-2 space-y-3">
        <img
          v-if="business.logo_url || business.cover_url"
          :src="business.logo_url || business.cover_url"
          :alt="business.name"
          class="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover shadow-lg border-4 border-white dark:border-neutral-900" />
        <div
          v-else
          class="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#53713a] text-[#fbe454] flex items-center justify-center text-3xl sm:text-4xl font-black shadow-lg border-4 border-white dark:border-neutral-900">
          {{ business.name.slice(0, 2).toUpperCase() }}
        </div>

        <div class="space-y-1">
          <div class="flex items-center justify-center gap-2">
            <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">
              {{ business.name }}
            </h1>
            <span
              class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#54713d] text-[#fbe454] text-[11px] font-black"
              :title="$t('business.verified_partner_title')">
              ✓
            </span>
          </div>
          <p class="text-xs sm:text-sm font-medium text-neutral-500 dark:text-neutral-400">
            @{{ business.slug }} · {{ localizeSector(business.sector, locale) }} · 📍 {{ business.province }}
          </p>
        </div>

        <p class="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl line-clamp-3">
          {{ business.description || $t('business.no_description') }}
        </p>

        <div class="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
          <span>👁 {{ liveViewCount }} lượt xem</span>
          <a
            v-if="business.website_url"
            :href="business.website_url"
            target="_blank"
            rel="noopener noreferrer"
            @click="trackContactClick"
            class="inline-flex items-center gap-1 hover:text-[#54713d] dark:hover:text-[#fbe454]">
            · 🌐 {{ business.website_url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] }} ↗
          </a>
          <span v-if="business.contact_phone">· 📞 {{ business.contact_phone }}</span>
          <span v-if="ratingAvg">· ★ {{ ratingAvg }}/5 ({{ ratingCount }})</span>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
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
            v-if="business.province === 'Ninh Bình'"
            :to="localePath('/lens?view=ninh-binh-3d')"
            class="px-5 py-2.5 rounded-full text-sm font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition">
            {{ $t('business.view_on_3d_map') }}
          </NuxtLink>

          <a
            v-if="business.contact_phone"
            :href="`tel:${business.contact_phone.replace(/\s+/g, '')}`"
            @click="trackContactClick"
            class="px-5 py-2.5 rounded-full text-sm font-bold bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition">
            {{ $t('business.direct_contact') }}
          </a>
        </div>
      </header>

      <div class="border-b border-black/[0.08] dark:border-white/10">
        <div class="flex items-center justify-center gap-6 sm:gap-10">
          <button
            type="button"
            @click="activeProfileTab = 'created'"
            :class="[
              'pb-3 text-sm font-extrabold tracking-tight border-b-2 transition',
              activeProfileTab === 'created'
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200',
            ]">
            {{ $t('profile.tab_created') }} <span class="ml-1 text-xs opacity-70">({{ linkedPosts.length }})</span>
          </button>
          <button
            type="button"
            @click="activeProfileTab = 'info'"
            :class="[
              'pb-3 text-sm font-extrabold tracking-tight border-b-2 transition',
              activeProfileTab === 'info'
                ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white'
                : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200',
            ]">
            {{ $t('business.tab_info_pricing') }}
          </button>
        </div>
      </div>

      <Transition name="vl-tab-switch" mode="out-in">
        <div v-if="activeProfileTab === 'created'" key="tab-created" class="space-y-5">
          <div v-if="asProductCards.length" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 items-start">
            <ProductCard :products="asProductCards" />
          </div>
          <div
            v-else
            class="max-w-lg mx-auto py-14 text-center space-y-2 rounded-3xl bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/10 p-8">
            <p class="text-sm font-bold text-neutral-900 dark:text-white">{{ $t('business.no_pins_yet') }}</p>
            <p class="text-xs text-neutral-500 dark:text-neutral-400">
              {{ $t('business.no_pins_hint') }}
            </p>
          </div>
        </div>

        <!-- TAB 2: THÔNG TIN & BẢNG GIÁ THAM KHẢO (Danh mục con trong profile) -->
        <div v-else key="tab-info" class="space-y-6">
          <!-- Gallery ảnh cơ sở -->
          <section v-if="galleryImages.length" class="rounded-[28px] overflow-hidden bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 shadow-sm p-2 bg-[#141a12]">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-2">
              <button
                type="button"
                @click="activeLightbox = galleryImages[0]!"
                class="group lg:col-span-7 aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-900 relative">
                <img
                  :src="galleryImages[0]"
                  :alt="business.name"
                  class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              </button>
              <div class="lg:col-span-5 grid grid-cols-2 gap-2">
                <button
                  v-for="(img, idx) in galleryImages.slice(1, 5)"
                  :key="idx"
                  type="button"
                  @click="activeLightbox = img"
                  class="group aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-900 relative">
                  <img
                    :src="img"
                    :alt="`${business.name} ${idx + 2}`"
                    class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
                </button>
              </div>
            </div>
          </section>

          <!-- Giới thiệu + Tiện ích + Vị trí -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section class="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-7 space-y-3 shadow-sm">
              <h2 class="text-lg font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_intro') }}</h2>
              <p class="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                {{ business.description || $t('business.no_description') }}
              </p>
              <div class="pt-2 border-t border-black/[0.06] dark:border-white/10 space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400">
                <div>📍 {{ business.address || business.province }}</div>
                <p v-if="business.nearby_area">{{ business.nearby_area }}</p>
              </div>
            </section>

            <section class="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-7 space-y-3 shadow-sm">
              <h2 class="text-lg font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_amenities') }}</h2>
              <div v-if="Array.isArray(business.amenities) && business.amenities.length" class="flex flex-wrap gap-2">
                <span
                  v-for="(am, i) in business.amenities"
                  :key="i"
                  class="px-3.5 py-1.5 rounded-full bg-[#f7f6f1] dark:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-200 border border-black/[0.05] dark:border-white/10">
                  ✓ {{ am }}
                </span>
              </div>
              <p v-else class="text-sm text-neutral-500">{{ $t('business.no_amenities') }}</p>
            </section>
          </div>

          <!-- Bảng giá tham khảo từ đối tác (không trung gian đặt dịch vụ) -->
          <section class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-7 space-y-4 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2.5">
                <h2 class="text-lg font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_offerings') }}</h2>
                <button
                  v-if="canManage"
                  type="button"
                  @click="openEditor()"
                  class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-extrabold hover:opacity-90">
                  ✎ Sửa ảnh &amp; bảng giá
                </button>
              </div>
              <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                {{ $t('business.offerings_disclaimer') }}
              </span>
            </div>
            <div v-if="offerings.length" class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                v-for="off in offerings"
                :key="off.id"
                class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 p-4 flex gap-3.5 items-center">
                <img v-if="off.image_url" :src="off.image_url" :alt="off.name" class="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                <div class="flex-1 min-w-0 space-y-1">
                  <div class="font-extrabold text-sm text-neutral-900 dark:text-white">{{ off.name }}</div>
                  <p v-if="off.description" class="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">{{ off.description }}</p>
                  <div class="text-sm font-black text-[#54713d] dark:text-[#fbe454]">
                    {{ formatPrice(off.price) }} <span class="text-xs font-semibold text-neutral-500">/ {{ off.unit }}</span>
                  </div>
                </div>
              </div>
            </div>
            <p v-else class="text-sm text-neutral-500">{{ $t('business.no_offerings') }}</p>
          </section>
        </div>
      </Transition>

      <!-- 5. Đánh giá của khách -->
      <section class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_reviews') }}</h2>

        <!-- Form đánh giá chỉ dành cho khách đã đăng nhập -->
        <div v-if="userId && business.status === 'approved'" class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/60 p-4 space-y-3">
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span>{{ $t('business.your_rating') }}:</span>
            <button
              v-for="star in [1, 2, 3, 4, 5]"
              :key="star"
              type="button"
              @click="reviewRating = star"
              :class="[
                'px-2.5 py-1 rounded-full transition',
                reviewRating >= star ? 'bg-[#fbe454] text-[#1c2b12]' : 'bg-white dark:bg-neutral-900 text-neutral-400',
              ]">
              ★ {{ star }}
            </button>
          </div>
          <div class="flex gap-2">
            <input
              v-model="reviewComment"
              type="text"
              :placeholder="$t('business.review_placeholder')"
              class="flex-1 h-10 px-4 rounded-full bg-white dark:bg-neutral-900 text-xs outline-none" />
            <button
              type="button"
              :disabled="submittingReview"
              @click="submitReview"
              class="px-5 h-10 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold">
              {{ $t('business.submit_review') }}
            </button>
          </div>
        </div>
        <div v-else-if="!userId" class="text-xs text-neutral-500">
          <NuxtLink :to="localePath('/login')" class="font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
            {{ $t('header.login') }}
          </NuxtLink>
          {{ $t('business.login_to_review') }}
        </div>

        <div v-if="reviews.length" class="space-y-3">
          <div v-for="rev in reviews" :key="rev.id" class="p-4 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/60 space-y-1">
            <div class="flex items-center justify-between text-xs gap-2">
              <span class="font-extrabold text-neutral-900 dark:text-white">{{ rev.author_name }}</span>
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] font-black">★ {{ rev.rating }}/5</span>
                <button
                  v-if="viewerIsAdmin || (userId && rev.user_id === userId)"
                  type="button"
                  @click="deleteReview(rev.id)"
                  class="text-[11px] font-extrabold text-red-600 dark:text-red-400 hover:underline">
                  🗑 Xoá
                </button>
              </div>
            </div>
            <p class="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">{{ rev.comment }}</p>
          </div>
        </div>
        <p v-else class="text-sm text-neutral-500">{{ $t('business.no_reviews') }}</p>
      </section>
    </div>

    <!-- Lightbox ảnh -->
    <div v-if="activeLightbox" @click="activeLightbox = null" class="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out">
      <img :src="activeLightbox" alt="Preview" class="max-w-full max-h-[88vh] rounded-2xl object-contain" />
    </div>
  </div>
</template>
