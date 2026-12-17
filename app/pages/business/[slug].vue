<!--app/pages/business/[slug].vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { slugifyVi } from '~/data/vietnamRegions';
import { useAccountRole } from '~/composables/useAccountRole';

const route = useRoute();
const localePath = useLocalePath();
const { t } = useI18n();
const { userId } = useAccountRole();

const slug = computed(() => route.params.slug?.toString() || '');
const { data, refresh, error: loadError } = await useFetch<any>(() => `/api/businesses/${slug.value}`);

const business = computed(() => data.value?.business || null);
const offerings = computed<any[]>(() => data.value?.offerings || []);
const reviews = computed<any[]>(() => data.value?.reviews || []);
const linkedPosts = computed<any[]>(() => data.value?.posts || []);
const ratingAvg = computed<number | null>(() => data.value?.ratingAvg ?? null);
const ratingCount = computed<number>(() => data.value?.ratingCount ?? 0);
const canManage = computed<boolean>(() => Boolean(data.value?.canManage));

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
  if (!num) return 'Liên hệ';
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

  <div v-else class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-5 lg:px-8 pt-3 pb-16">
    <div class="max-w-7xl mx-auto space-y-7">
      <!-- Breadcrumb + Owner Actions -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <NuxtLink :to="localePath('/business')" class="text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-[#54713d] dark:hover:text-[#fbe454]">
          ← {{ $t('business.directory_title') }}
        </NuxtLink>

        <div v-if="canManage" class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="editing ? (editing = false) : openEditor()"
            class="px-4 py-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-extrabold transition">
            {{ editing ? $t('business.close_editor') : $t('business.edit_profile') }}
          </button>
          <NuxtLink
            :to="localePath(`/create?businessId=${business.id}&province=${encodeURIComponent(business.province)}`)"
            class="px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold transition">
            + {{ $t('business.publish_from_profile') }}
          </NuxtLink>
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
              <option value="Resort & Lưu trú">Resort &amp; Lưu trú</option>
              <option value="Làng nghề & Thủ công">Làng nghề &amp; Thủ công</option>
              <option value="Tour & Trải nghiệm">Tour &amp; Trải nghiệm</option>
              <option value="Văn hoá & Đặc sản">Văn hoá &amp; Đặc sản</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">URL Ảnh bìa</label>
            <input v-model="editForm.cover_url" type="url" class="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">URL Logo</label>
            <input v-model="editForm.logo_url" type="url" class="w-full h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold mb-1">{{ $t('business.field_intro') }}</label>
          <textarea v-model="editForm.description" rows="3" class="w-full p-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none"></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input v-model="editForm.address" type="text" placeholder="Địa chỉ" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.geo_lat" type="text" placeholder="Vĩ độ (VD: 16.0544)" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.geo_lng" type="text" placeholder="Kinh độ (VD: 108.2022)" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input v-model="editForm.contact_phone" type="text" placeholder="SĐT / Zalo" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.contact_email" type="email" placeholder="Email" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.website_url" type="url" placeholder="Website" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input v-model="editForm.nearby_area" type="text" placeholder="Khu vực xung quanh" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
          <input v-model="editForm.amenitiesText" type="text" placeholder="Tiện ích (ngăn bởi dấu phẩy)" class="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none" />
        </div>

        <!-- Quản lý Dịch vụ & Bảng giá -->
        <div class="space-y-2.5 pt-2 border-t border-black/10 dark:border-white/10">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold uppercase text-[#54713d] dark:text-[#fbe454]">{{ $t('business.section_offerings') }}</span>
            <button type="button" @click="addOfferRow" class="px-3 py-1 rounded-full bg-[#54713d]/15 text-[#54713d] dark:text-[#fbe454] text-xs font-bold">
              + Thêm dịch vụ
            </button>
          </div>
          <div v-for="(off, idx) in editForm.offerings" :key="idx" class="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-[#f7f6f1] dark:bg-neutral-800/60">
            <input v-model="off.name" type="text" placeholder="Tên gói/phòng/tour" class="sm:col-span-3 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
            <input v-model="off.price" type="number" placeholder="Giá VNĐ" class="sm:col-span-2 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
            <input v-model="off.unit" type="text" placeholder="Đơn vị" class="sm:col-span-2 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
            <input v-model="off.description" type="text" placeholder="Mô tả ngắn" class="sm:col-span-4 h-9 px-3 rounded-lg bg-white dark:bg-neutral-900 text-xs outline-none" />
            <button type="button" @click="removeOfferRow(idx)" class="sm:col-span-1 h-9 rounded-lg bg-red-100 text-red-700 text-xs font-bold">✕</button>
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

      <!-- PHẦN TRÊN (kiểu Booking.com x 5bit Agency): Gallery 1 lớn + 4 nhỏ với hover zoom mượt -->
      <section class="rounded-[28px] overflow-hidden bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 shadow-sm">
        <div v-if="galleryImages.length" class="grid grid-cols-1 lg:grid-cols-12 gap-2 p-2 bg-[#141a12]">
          <button
            type="button"
            @click="activeLightbox = galleryImages[0]!"
            class="group lg:col-span-7 aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-900 relative">
            <img
              :src="galleryImages[0]"
              :alt="business.name"
              class="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <span class="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
              Xem ảnh lớn ({{ galleryImages.length }} ảnh)
            </span>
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
                class="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]" />
              <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </button>
            <div
              v-for="blank in Math.max(0, 4 - galleryImages.slice(1, 5).length)"
              :key="`blank-${blank}`"
              class="aspect-[16/10] rounded-2xl bg-[#1e281b] flex items-center justify-center text-white/30 text-[11px] font-semibold">
              VINALENS
            </div>
          </div>
        </div>
        <div v-else class="p-10 text-center bg-gradient-to-r from-[#233318] to-[#3f572c] text-white/85 text-sm">
          {{ $t('business.no_gallery_yet') }}
        </div>

        <!-- Tên, Badge xác minh kiểu Booking.com, Điểm đánh giá & CTA -->
        <div class="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div class="flex items-start gap-4">
            <img
              v-if="business.logo_url"
              :src="business.logo_url"
              :alt="business.name"
              class="w-16 h-16 rounded-2xl object-cover border border-black/10 dark:border-white/15 flex-shrink-0" />
            <div
              v-else
              class="w-16 h-16 rounded-2xl bg-[#54713d] text-[#fbe454] font-black text-xl flex items-center justify-center flex-shrink-0">
              {{ business.name.slice(0, 2).toUpperCase() }}
            </div>

            <div class="space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full bg-[#54713d] text-white text-[10px] font-extrabold uppercase tracking-wide">
                  ✓ Đã xác minh listing
                </span>
                <span class="px-2.5 py-0.5 rounded-full bg-[#54713d]/15 text-[#54713d] dark:bg-[#54713d]/35 dark:text-[#fbe454] text-[11px] font-extrabold uppercase">
                  {{ business.sector }}
                </span>
                <span v-if="business.status === 'pending'" class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                  {{ $t('business.status_pending') }}
                </span>
                <NuxtLink :to="localePath(`/provinces/${slugifyVi(business.province)}`)" class="text-xs font-bold text-neutral-500 hover:underline">
                  📍 {{ business.province }}
                </NuxtLink>
              </div>
              <h1 class="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white tracking-tight">{{ business.name }}</h1>
              <div class="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                <span v-if="business.address">{{ business.address }}</span>
                <NuxtLink
                  v-if="business.province === 'Ninh Bình'"
                  :to="localePath('/lens?view=ninh-binh-3d')"
                  class="font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
                  Xem vị trí trên Bản đồ 3D →
                </NuxtLink>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <div class="flex items-center gap-3 bg-[#f7f6f1] dark:bg-neutral-800/80 rounded-2xl px-4 py-2.5 border border-black/[0.05] dark:border-white/10">
              <div class="w-10 h-10 rounded-xl bg-[#54713d] text-[#fbe454] font-black text-base flex items-center justify-center">
                {{ ratingAvg ? ratingAvg : '★' }}
              </div>
              <div class="text-xs leading-tight">
                <div class="font-extrabold text-neutral-900 dark:text-white">{{ $t('business.rating_label') }}</div>
                <div class="text-neutral-500 dark:text-neutral-400">
                  {{ ratingCount ? `${ratingCount} ${$t('business.review_count_unit')}` : 'Đối tác chính thức' }}
                </div>
              </div>
            </div>

            <a
              v-if="business.contact_phone"
              :href="`tel:${business.contact_phone.replace(/\s+/g, '')}`"
              class="px-5 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-black transition active:scale-95 shadow-sm">
              📞 {{ business.contact_phone }}
            </a>
          </div>
        </div>
      </section>

      <!-- PHẦN DƯỚI: Giới thiệu -> Dịch vụ & bảng giá -> Vị trí -> Tiện ích -> Đánh giá -->
      <!-- 1. Giới thiệu doanh nghiệp -->
      <section class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-3 shadow-sm">
        <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_intro') }}</h2>
        <p class="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
          {{ business.description || $t('business.no_description') }}
        </p>
        <div class="flex flex-wrap gap-3 pt-2 text-xs text-neutral-600 dark:text-neutral-400">
          <span v-if="business.contact_phone">📞 {{ business.contact_phone }}</span>
          <span v-if="business.contact_email">✉ {{ business.contact_email }}</span>
          <a v-if="business.website_url" :href="business.website_url" target="_blank" rel="noopener noreferrer" class="font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
            🌐 {{ business.website_url }} ↗
          </a>
        </div>
      </section>

      <!-- 2. Dịch vụ & bảng giá -->
      <section class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-4 shadow-sm">
        <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_offerings') }}</h2>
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

      <!-- 3. Vị trí & khu vực xung quanh + 4. Tiện ích chính -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section class="lg:col-span-6 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-3 shadow-sm">
          <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_location') }}</h2>
          <div class="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            📍 {{ business.address || business.province }}
          </div>
          <div v-if="business.geo_lat && business.geo_lng" class="text-xs text-neutral-500">
            Toạ độ: {{ business.geo_lat }}, {{ business.geo_lng }}
          </div>
          <p class="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {{ business.nearby_area || `${business.province} · ${business.region}` }}
          </p>
        </section>

        <section class="lg:col-span-6 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-3 shadow-sm">
          <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('business.section_amenities') }}</h2>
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

      <!-- Bài đăng đã tạo của doanh nghiệp (kiểu 5bit Agency x Pinterest Created) -->
      <section v-if="linkedPosts.length" class="rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] dark:border-white/10 pb-3">
          <div class="flex items-center gap-3">
            <h2 class="text-xl font-extrabold text-neutral-900 dark:text-white">
              Đã tạo ({{ linkedPosts.length }})
            </h2>
            <span class="text-xs text-neutral-500 dark:text-neutral-400">
              Góc nhìn cơ sở &amp; trải nghiệm khu vực {{ business.province }}
            </span>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <NuxtLink
            v-for="post in linkedPosts"
            :key="post.id"
            :to="localePath(`/product/${post.slug}-VL${post.id}`)"
            class="group rounded-2xl overflow-hidden bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col">
            <div class="aspect-[16/10] overflow-hidden relative bg-neutral-900">
              <img
                :src="(Array.isArray(post.images) && post.images[0]) || post.image_url"
                :alt="post.title"
                class="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <span
                v-if="Array.isArray(post.images) && post.images.length > 1"
                class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-bold">
                1/{{ post.images.length }} ảnh
              </span>
            </div>
            <div class="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
              <div>
                <div class="text-sm font-extrabold text-neutral-900 dark:text-white line-clamp-2 group-hover:text-[#54713d] dark:group-hover:text-[#fbe454] transition-colors">
                  {{ post.title }}
                </div>
                <p v-if="post.description" class="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 mt-1.5 leading-relaxed">
                  {{ post.description }}
                </p>
              </div>
              <div class="pt-2 text-[11px] font-bold text-[#54713d] dark:text-[#fbe454]">
                Xem chi tiết &amp; ảnh khu vực →
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>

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
            Đăng nhập
          </NuxtLink>
          để gửi đánh giá trải nghiệm cho doanh nghiệp này.
        </div>

        <div v-if="reviews.length" class="space-y-3">
          <div v-for="rev in reviews" :key="rev.id" class="p-4 rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/60 space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="font-extrabold text-neutral-900 dark:text-white">{{ rev.author_name }}</span>
              <span class="px-2 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] font-black">★ {{ rev.rating }}/5</span>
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
