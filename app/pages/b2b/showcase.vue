<!--app/pages/b2b/showcase.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { DEFAULT_B2B_DEMO_BANNER } from '~/composables/useB2BShowcaseConfig';

const localePath = useLocalePath();
const { isAdmin } = useAccountRole();
const {
  demoBannerImage,
  showcasePostIds,
  loadB2BConfig,
  uploadAdminB2BImage,
  setDemoBannerImage,
  saveShowcasePostIds,
} = useB2BShowcaseConfig();

useHead({
  title: 'Demo Sản Phẩm SMEs · VINALENS Ninh Bình',
});

const isLoading = ref(true);
const allSmePosts = ref<any[]>([]);
const selectedBizSlug = ref<string>('all');
const addModalOpen = ref(false);
const modalBizFilter = ref<string>('all');
const modalSearch = ref('');
const savingIds = ref(false);
const uploadingBanner = ref(false);
const bannerInputRef = ref<HTMLInputElement | null>(null);

const fetchSmePosts = async () => {
  isLoading.value = true;
  try {
    await loadB2BConfig();
    const res = await $fetch<any>('/api/products', {
      query: { field: 'DATE', order: 'DESC' },
    });
    const nodes = Array.isArray(res?.products?.nodes) ? res.products.nodes : [];
    const onlySme = nodes.filter((p: any) => Boolean(p?.businessId));
    allSmePosts.value = onlySme;

    // Nếu chưa khởi tạo danh sách, mặc định hiển thị toàn bộ bài SMEs hiện có
    if (showcasePostIds.value === null) {
      showcasePostIds.value = onlySme.map((p: any) => Number(p.databaseId));
    }
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchSmePosts();
});

const activeIdSet = computed(() => new Set(showcasePostIds.value || []));

const showcasedPosts = computed(() => {
  const ids = showcasePostIds.value;
  if (!ids) return allSmePosts.value;
  const byId = new Map<number, any>();
  for (const p of allSmePosts.value) byId.set(Number(p.databaseId), p);
  const ordered: any[] = [];
  for (const id of ids) {
    const found = byId.get(Number(id));
    if (found) ordered.push(found);
  }
  return ordered;
});

const filteredShowcasedPosts = computed(() => {
  if (selectedBizSlug.value === 'all') return showcasedPosts.value;
  return showcasedPosts.value.filter((p) => p.businessSlug === selectedBizSlug.value);
});

const smeFilterTabs = computed(() => {
  const map = new Map<string, { slug: string; name: string; count: number }>();
  for (const p of showcasedPosts.value) {
    if (!p.businessSlug) continue;
    const cur = map.get(p.businessSlug);
    if (cur) cur.count++;
    else map.set(p.businessSlug, { slug: p.businessSlug, name: p.businessName || p.businessSlug, count: 1 });
  }
  return Array.from(map.values());
});

// Các bài đăng CÓ SẴN của SMEs chưa nằm trong trang Demo (để Admin bấm dấu + thêm vào)
const availableSmePostsToAdd = computed(() => {
  const q = modalSearch.value.trim().toLowerCase();
  return allSmePosts.value.filter((p) => {
    if (activeIdSet.value.has(Number(p.databaseId))) return false;
    if (modalBizFilter.value !== 'all' && p.businessSlug !== modalBizFilter.value) return false;
    if (q) {
      const hay = `${p.name || ''} ${p.businessName || ''} ${p.province || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const allSmeBusinessesInPool = computed(() => {
  const map = new Map<string, string>();
  for (const p of allSmePosts.value) {
    if (p.businessSlug) map.set(p.businessSlug, p.businessName || p.businessSlug);
  }
  return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
});

const removeFromShowcase = async (postId: number) => {
  if (!isAdmin.value || savingIds.value) return;
  savingIds.value = true;
  try {
    const cur = showcasePostIds.value || allSmePosts.value.map((p) => Number(p.databaseId));
    const next = cur.filter((id) => Number(id) !== Number(postId));
    await saveShowcasePostIds(next);
    push.success('Đã gỡ bài khỏi trang Demo sản phẩm.');
  } catch (err: any) {
    push.error(err?.message || 'Không thể cập nhật danh sách Demo.');
  } finally {
    savingIds.value = false;
  }
};

const addToShowcase = async (postId: number) => {
  if (!isAdmin.value || savingIds.value) return;
  savingIds.value = true;
  try {
    const cur = showcasePostIds.value || [];
    await saveShowcasePostIds([Number(postId), ...cur]);
    push.success('Đã thêm bài SME vào trang Demo sản phẩm!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể thêm bài vào Demo.');
  } finally {
    savingIds.value = false;
  }
};

const addAllFilteredToShowcase = async () => {
  if (!isAdmin.value || savingIds.value || !availableSmePostsToAdd.value.length) return;
  savingIds.value = true;
  try {
    const addIds = availableSmePostsToAdd.value.map((p) => Number(p.databaseId));
    const cur = showcasePostIds.value || [];
    await saveShowcasePostIds([...addIds, ...cur]);
    push.success(`Đã thêm ${addIds.length} bài SME vào trang Demo!`);
  } catch (err: any) {
    push.error(err?.message || 'Không thể thêm bài vào Demo.');
  } finally {
    savingIds.value = false;
  }
};

const onPickBannerFile = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  uploadingBanner.value = true;
  try {
    const url = await uploadAdminB2BImage(file);
    await setDemoBannerImage(url);
    push.success('Đã cập nhật ảnh VINALENS Demo!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh lên.');
  } finally {
    uploadingBanner.value = false;
  }
};

const resetDefaultBanner = async () => {
  if (!isAdmin.value) return;
  uploadingBanner.value = true;
  try {
    await setDemoBannerImage(DEFAULT_B2B_DEMO_BANNER);
    push.success('Đã khôi phục ảnh VINALENS Ninh Bình mặc định.');
  } catch (err: any) {
    push.error(err?.message || 'Không thể khôi phục ảnh.');
  } finally {
    uploadingBanner.value = false;
  }
};

const getPostThumb = (p: any): string => {
  if (Array.isArray(p?.images) && p.images.length > 0) return p.images[0];
  if (p?.image?.sourceUrl) return p.image.sourceUrl;
  return '/images/atlas/ninh-binh-01.jpg';
};
</script>

<template>
  <div class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] px-3 sm:px-6 lg:px-8 py-6 pb-16">
    <div class="max-w-7xl mx-auto space-y-6">
      <!-- Top navigation -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <NuxtLink
          :to="localePath('/b2b#packages')"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#1a1a1a] border border-black/[0.08] dark:border-white/[0.1] text-sm font-bold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
          <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" />
          <span>Quay lại Gói giải pháp B2B</span>
        </NuxtLink>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Nút + trên thanh đầu trang CHỈ Admin mới thấy -->
          <button
            v-if="isAdmin"
            type="button"
            @click="addModalOpen = true"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs sm:text-sm font-extrabold shadow-sm transition active:scale-95">
            <span class="text-base leading-none font-black">+</span>
            <span>Thêm bài có sẵn của SMEs ({{ availableSmePostsToAdd.length }})</span>
          </button>

          <NuxtLink
            :to="localePath('/lens?view=ninh-binh-3d')"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-extrabold transition">
            <span>Mở Bản đồ Ninh Bình 3D →</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Khung Banner trọng tâm VINALENS NINH BÌNH -->
      <section class="relative rounded-[28px] sm:rounded-[34px] overflow-hidden border border-[#54713d]/35 shadow-xl bg-[#1a2816]">
        <div class="relative h-48 sm:h-64 lg:h-72 w-full">
          <img
            :src="demoBannerImage"
            alt="VINALENS Ninh Bình — Demo Sản Phẩm SMEs"
            class="w-full h-full object-cover object-[center_43%] block" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/20 pointer-events-none" />

          <!-- Quyền Admin đổi ảnh ngay trên banner -->
          <div v-if="isAdmin" class="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
            <input ref="bannerInputRef" type="file" accept="image/*" class="hidden" @change="onPickBannerFile" />
            <button
              type="button"
              :disabled="uploadingBanner"
              @click="bannerInputRef?.click()"
              class="px-3.5 py-1.5 rounded-full bg-black/70 hover:bg-[#fbe454] text-white hover:text-[#1c2b12] backdrop-blur-md border border-white/25 text-xs font-extrabold transition shadow">
              {{ uploadingBanner ? 'Đang tải...' : '📷 Đổi ảnh Banner Demo' }}
            </button>
            <button
              v-if="demoBannerImage !== DEFAULT_B2B_DEMO_BANNER"
              type="button"
              :disabled="uploadingBanner"
              @click="resetDefaultBanner"
              class="px-3 py-1.5 rounded-full bg-black/65 hover:bg-white text-white hover:text-neutral-900 backdrop-blur-md border border-white/20 text-xs font-bold transition">
              Mặc định
            </button>
          </div>

          <div class="absolute bottom-4 left-5 right-5 sm:bottom-6 sm:left-7 sm:right-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white">
            <div class="space-y-1">
              <span class="inline-block px-3 py-0.5 rounded-full bg-[#fbe454] text-[#1c2b12] text-[10px] sm:text-[11px] font-black uppercase tracking-wider">
                KHÔNG GIAN DEMO SẢN PHẨM THỰC TẾ
              </span>
              <h1 class="text-xl sm:text-3xl font-extrabold tracking-tight drop-shadow">
                Tổng Hợp Bài Đăng &amp; Sản Phẩm Của Đối Tác SMEs
              </h1>
            </div>
            <span class="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-xs font-bold text-[#fbe454]">
              {{ showcasedPosts.length }} sản phẩm đang trưng bày
            </span>
          </div>
        </div>
      </section>

      <!-- Bộ lọc theo từng SME -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="selectedBizSlug = 'all'"
          :class="[
            'px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition',
            selectedBizSlug === 'all'
              ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
              : 'bg-white dark:bg-[#1a1a1a] text-neutral-700 dark:text-neutral-300 border border-black/[0.08] dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800',
          ]">
          Tất cả SMEs ({{ showcasedPosts.length }})
        </button>
        <button
          v-for="tab in smeFilterTabs"
          :key="tab.slug"
          type="button"
          @click="selectedBizSlug = tab.slug"
          :class="[
            'px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition',
            selectedBizSlug === tab.slug
              ? 'bg-[#54713d] text-white shadow-xs'
              : 'bg-white dark:bg-[#1a1a1a] text-neutral-700 dark:text-neutral-300 border border-black/[0.08] dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-neutral-800',
          ]">
          {{ tab.name }} ({{ tab.count }})
        </button>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        <ProductsSkeleton />
      </div>

      <!-- Lưới sản phẩm Demo SMEs + Ô dấu (+) dành riêng cho Admin -->
      <div v-else class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-start">
        <!-- Ô DẤU (+) CHỈ ADMIN MỚI THẤY -->
        <button
          v-if="isAdmin"
          type="button"
          @click="addModalOpen = true"
          class="group min-h-[250px] sm:min-h-[290px] rounded-2xl border-2 border-dashed border-[#54713d]/60 dark:border-[#fbe454]/50 hover:border-[#54713d] dark:hover:border-[#fbe454] bg-white/70 dark:bg-[#181818]/80 hover:bg-[#54713d]/5 dark:hover:bg-[#fbe454]/5 p-5 flex flex-col items-center justify-center text-center gap-3 transition cursor-pointer shadow-xs">
          <span class="w-14 h-14 rounded-full bg-[#54713d] group-hover:bg-[#fbe454] text-white group-hover:text-[#1c2b12] flex items-center justify-center text-3xl font-black shadow-md transition-transform duration-200 group-hover:scale-110">
            +
          </span>
          <div class="space-y-1">
            <div class="text-sm font-extrabold text-neutral-900 dark:text-white">
              Thêm bài có sẵn của SMEs
            </div>
            <p class="text-xs text-neutral-500 dark:text-neutral-400">
              Chọn từ {{ availableSmePostsToAdd.length }} bài SMEs chưa đưa vào trang Demo
            </p>
          </div>
        </button>

        <!-- Danh sách thẻ bài đăng SMEs -->
        <div
          v-for="post in filteredShowcasedPosts"
          :key="post.databaseId"
          class="relative group/demo">
          <!-- Nút gỡ khỏi trang Demo (CHỈ ADMIN THẤY) -->
          <button
            v-if="isAdmin"
            type="button"
            :disabled="savingIds"
            @click.stop.prevent="removeFromShowcase(post.databaseId)"
            title="Gỡ bài này khỏi trang Demo (không xoá bài gốc của SME)"
            class="absolute top-2.5 left-2.5 z-20 px-2.5 py-1 rounded-full bg-red-600/90 hover:bg-red-700 text-white text-[11px] font-extrabold shadow-md backdrop-blur-sm transition">
            ✕ Gỡ khỏi Demo
          </button>

          <ProductCard :products="[post]" />
        </div>
      </div>

      <div
        v-if="!isLoading && filteredShowcasedPosts.length === 0"
        class="rounded-3xl bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-10 text-center space-y-3">
        <p class="text-sm font-bold text-neutral-700 dark:text-neutral-300">
          Chưa có bài đăng SME nào trong mục này.
        </p>
        <button
          v-if="isAdmin"
          type="button"
          @click="addModalOpen = true"
          class="px-5 py-2.5 rounded-full bg-[#54713d] text-white text-xs sm:text-sm font-extrabold">
          + Chọn bài có sẵn của SMEs đưa vào Demo
        </button>
      </div>
    </div>

    <!-- Modal Admin chọn bài ĐÃ CÓ SẴN CỦA SMEs để thêm vào trang Demo -->
    <div
      v-if="isAdmin && addModalOpen"
      class="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="addModalOpen = false">
      <div class="w-full max-w-3xl max-h-[86vh] rounded-3xl bg-white dark:bg-[#181818] border border-black/10 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden">
        <div class="px-5 sm:px-6 py-4 border-b border-black/[0.08] dark:border-white/10 flex items-center justify-between gap-3">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white">
              Thêm bài đăng đã có sẵn của SMEs vào trang Demo
            </h2>
            <p class="text-xs text-neutral-500 dark:text-neutral-400">
              Chỉ hiển thị các bài đã đăng của SMEs chưa có mặt trên trang Demo
            </p>
          </div>
          <button
            type="button"
            @click="addModalOpen = false"
            class="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center font-bold text-sm">
            ✕
          </button>
        </div>

        <div class="px-5 sm:px-6 py-3 border-b border-black/[0.06] dark:border-white/10 flex flex-col sm:flex-row gap-2.5">
          <select
            v-model="modalBizFilter"
            class="h-10 px-3.5 rounded-xl bg-[#f3f3ef] dark:bg-neutral-800 text-xs sm:text-sm font-bold outline-none">
            <option value="all">Tất cả doanh nghiệp SMEs</option>
            <option v-for="b in allSmeBusinessesInPool" :key="b.slug" :value="b.slug">{{ b.name }}</option>
          </select>
          <input
            v-model="modalSearch"
            type="text"
            placeholder="Tìm theo tên bài đăng..."
            class="flex-1 h-10 px-3.5 rounded-xl bg-[#f3f3ef] dark:bg-neutral-800 text-xs sm:text-sm outline-none" />
          <button
            v-if="availableSmePostsToAdd.length > 0"
            type="button"
            :disabled="savingIds"
            @click="addAllFilteredToShowcase"
            class="h-10 px-4 rounded-xl bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold whitespace-nowrap">
            + Thêm tất cả ({{ availableSmePostsToAdd.length }})
          </button>
        </div>

        <div class="p-5 sm:px-6 overflow-y-auto flex-1">
          <div v-if="availableSmePostsToAdd.length === 0" class="py-12 text-center text-sm text-neutral-500">
            Tất cả bài đăng hiện có của SMEs đều đã được đưa vào trang Demo!
          </div>
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="item in availableSmePostsToAdd"
              :key="item.databaseId"
              class="rounded-2xl border border-black/[0.08] dark:border-white/10 p-3 flex items-center gap-3 bg-[#faf9f5] dark:bg-neutral-900/70">
              <div class="relative w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-neutral-200 dark:bg-neutral-800">
                <img :src="getPostThumb(item)" :alt="item.name" class="w-full h-full object-cover" />
                <span
                  v-if="item.videoUrl"
                  class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                  ▶ Video
                </span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-xs sm:text-sm font-extrabold text-neutral-900 dark:text-white line-clamp-1">
                  {{ item.name }}
                </div>
                <div class="text-[11px] font-bold text-[#54713d] dark:text-[#fbe454] truncate mt-0.5">
                  {{ item.businessName }}
                </div>
              </div>
              <button
                type="button"
                :disabled="savingIds"
                @click="addToShowcase(item.databaseId)"
                class="px-3.5 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs font-extrabold flex-shrink-0 transition active:scale-95">
                + Thêm
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
