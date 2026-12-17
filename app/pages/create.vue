<!--app/pages/create.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';
import { IMAGE_EFFECTS, getEffectFilterClass } from '~/utils/imageEffects';
import { useAccountRole } from '~/composables/useAccountRole';
import { POST_CATEGORIES } from '~~/shared/constants/categories';

useHead({ title: 'Đăng ảnh & Quản lý bài ghim' });

const supabase = useSupabaseClient<any>();
const user = useSupabaseUser();
const session = useSupabaseSession();
const route = useRoute();
const localePath = useLocalePath();
const { canPublish, refreshRoleAndAdmin } = useAccountRole();

const userId = computed(() => (user.value as any)?.id || (user.value as any)?.sub || session.value?.user?.id || null);
const editId = computed(() => (route.query.edit ? Number(route.query.edit) : null));
const businessId = ref<number | null>(route.query.businessId ? Number(route.query.businessId) : null);
const myBusinesses = ref<any[]>([]);

const title = ref('');
const province = ref(route.query.province?.toString() || 'Hà Nội');
const region = ref(route.query.region?.toString() || 'Đồng bằng sông Hồng');
const category = ref<string>('for-you');
const imageEffect = ref('none');
const images = ref<string[]>([]);
const videoUrl = ref('');
const urlInput = ref('');
const description = ref('');
const activePreviewIndex = ref(0);

const uploading = ref(false);
const submitting = ref(false);
const errorMsg = ref('');
const isAdmin = ref(false);

const allProvinces = computed(() =>
  VIETNAM_REGIONS.flatMap((r) => r.provinces.map((p) => ({ province: p.name, region: r.name })))
);

watch(province, (newProv) => {
  const found = allProvinces.value.find((item) => item.province === newProv);
  if (found) {
    region.value = found.region;
  }
});

onMounted(async () => {
  await refreshRoleAndAdmin(true);
  const { data: adminFlag } = await supabase.rpc('is_admin');
  isAdmin.value = Boolean(adminFlag);

  try {
    const bizRes: any = await $fetch('/api/businesses', { query: { mine: '1' } });
    myBusinesses.value = bizRes?.businesses || [];
    if (!businessId.value && myBusinesses.value.length === 1) {
      businessId.value = myBusinesses.value[0].id;
    }
  } catch {}

  if (editId.value) {
    const { data, error } = await supabase.from('posts').select('*').eq('id', editId.value).maybeSingle();
    if (error) {
      errorMsg.value = error.message || 'Không tải được dữ liệu bài viết cần sửa.';
      return;
    }
    if (data) {
      title.value = data.title;
      province.value = data.province || data.location;
      region.value = data.region;
      category.value = data.category;
      description.value = data.description;
      imageEffect.value = data.image_effect || 'none';
      videoUrl.value = data.video_url || '';
      const loadedImgs = Array.isArray(data.images) && data.images.length > 0 ? data.images : [data.image_url];
      images.value = loadedImgs.filter(Boolean);
    }
  }
});

const handleFileUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const files = input.files;
  if (!files || !files.length || !userId.value) return;

  uploading.value = true;
  errorMsg.value = '';
  const uploadedUrls: string[] = [];

  try {
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const isVid = file.type.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext);
      const filePath = `${userId.value}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from('post-images').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (error) throw error;

      const { data: pub } = supabase.storage.from('post-images').getPublicUrl(filePath);
      if (pub?.publicUrl) {
        if (isVid) {
          videoUrl.value = pub.publicUrl;
          push.success('Đã tải video ngắn lên Supabase Storage!');
        } else {
          uploadedUrls.push(pub.publicUrl);
        }
      }
    }

    if (uploadedUrls.length > 0) {
      images.value = [...images.value, ...uploadedUrls];
      activePreviewIndex.value = 0;
      push.success(`Đã tải lên ${uploadedUrls.length} ảnh lên Supabase Storage!`);
    }
  } catch (err: any) {
    errorMsg.value =
      err?.message || 'Không thể tải ảnh lên bucket "post-images" (kiểm tra dung lượng tối đa 5MB hoặc dán URL ảnh bên dưới).';
  } finally {
    uploading.value = false;
    input.value = '';
  }
};

const addImageUrl = () => {
  const val = urlInput.value.trim();
  if (!val) return;
  images.value = [...images.value, val];
  urlInput.value = '';
  activePreviewIndex.value = images.value.length - 1;
};

const removeImage = (idx: number) => {
  images.value.splice(idx, 1);
  if (activePreviewIndex.value >= images.value.length) {
    activePreviewIndex.value = Math.max(0, images.value.length - 1);
  }
};

const handleSubmit = async () => {
  errorMsg.value = '';
  if (!userId.value) {
    await navigateTo(localePath('/login'));
    return;
  }
  if (!canPublish.value) {
    errorMsg.value = 'Tài khoản Khách du lịch chỉ được xem, lưu & bình luận — không được đăng bài mới.';
    push.error(errorMsg.value);
    return;
  }

  // Chỉ giữ validation cần thiết & báo lỗi cụ thể từng trường
  if (!title.value.trim()) {
    errorMsg.value = 'Vui lòng nhập tiêu đề bài viết.';
    return;
  }
  if (!images.value.length && !videoUrl.value.trim()) {
    errorMsg.value = 'Vui lòng tải lên ít nhất 1 ảnh hoặc video ngắn trước khi đăng.';
    return;
  }
  if (!province.value || !region.value) {
    errorMsg.value = 'Vui lòng chọn Tỉnh/Thành phố và Vùng miền.';
    return;
  }
  if (!category.value) {
    errorMsg.value = 'Vui lòng chọn danh mục hiển thị.';
    return;
  }

  submitting.value = true;
  try {
    const payload = {
      title: title.value.trim(),
      province: province.value,
      region: region.value,
      category: category.value,
      images: images.value,
      video_url: videoUrl.value.trim() || null,
      image_effect: imageEffect.value,
      description: description.value.trim(),
      business_id: businessId.value,
    };

    if (editId.value) {
      await $fetch(`/api/posts/${editId.value}`, {
        method: 'PATCH',
        body: payload,
      });
      push.success('Đã cập nhật bài đăng thành công!');
      await navigateTo(localePath('/manage-posts'));
    } else {
      const res: any = await $fetch('/api/posts', {
        method: 'POST',
        body: payload,
      });
      const createdSlug = res?.post?.slug;
      push.success('Đăng bài mới thành công!');
      await navigateTo(localePath(createdSlug ? `/product/${createdSlug}` : '/manage-posts'));
    }
  } catch (err: any) {
    errorMsg.value =
      err?.data?.statusMessage ||
      err?.statusMessage ||
      err?.message ||
      'Không thể lưu bài viết. Vui lòng thử lại.';
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div class="max-w-5xl mx-auto px-3 lg:px-6 py-4">
    <div v-if="!canPublish" class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-6 sm:p-10 text-center max-w-xl mx-auto my-6 space-y-4">
      <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        Giới hạn vai trò · Tài khoản Khách du lịch
      </span>
      <h1 class="text-2xl font-black text-neutral-900 dark:text-white">
        Khách du lịch chỉ được bình luận, không đăng content mới
      </h1>
      <p class="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
        Chỉ tài khoản <strong>Doanh nghiệp (SME / Đối tác B2B)</strong> mới có quyền tải ảnh và đăng bài viết thương hiệu lên hệ thống VINALENS.
      </p>
      <div class="flex flex-wrap justify-center gap-3 pt-2">
        <NuxtLink :to="localePath('/')" class="px-5 py-2.5 rounded-full bg-[#f0f0ec] dark:bg-neutral-800 text-sm font-bold text-neutral-800 dark:text-white">
          ← Quay lại khám phá
        </NuxtLink>
        <NuxtLink :to="localePath('/b2b')" class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-sm font-bold transition">
          Tìm hiểu tài khoản Doanh nghiệp B2B →
        </NuxtLink>
      </div>
    </div>

    <div v-else class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 lg:p-8">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 mb-2">
            Route bảo vệ · Tự quản lý ảnh & hiệu ứng
          </span>
          <h1 class="text-2xl font-black">{{ editId ? 'Chỉnh sửa bài ghim' : 'Tạo bài ghim VINALENS mới' }}</h1>
        </div>
        <NuxtLink
          :to="localePath('/manage-posts')"
          class="px-4 py-2 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition">
          Quản lý bài đăng →
        </NuxtLink>
      </div>

      <form @submit.prevent="handleSubmit" novalidate class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Cột trái: Upload ảnh, Album nhiều ảnh, Hiệu ứng -->
        <div class="lg:col-span-5 space-y-4">
          <div class="relative rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 aspect-[3/4] flex items-center justify-center">
            <video
              v-if="videoUrl"
              :src="videoUrl"
              :poster="images[activePreviewIndex]"
              controls
              muted
              loop
              playsinline
              :class="['w-full h-full object-cover bg-black', getEffectFilterClass(imageEffect)]" />
            <img
              v-else-if="images[activePreviewIndex]"
              :src="images[activePreviewIndex]"
              alt="Xem trước"
              :class="['w-full h-full object-cover transition-all duration-300', getEffectFilterClass(imageEffect)]" />
            <div v-else class="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Chưa có ảnh hoặc video — hãy tải lên từ máy hoặc dán URL bên dưới.
            </div>
            <span v-if="images.length > 1" class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-bold">
              {{ activePreviewIndex + 1 }}/{{ images.length }}
            </span>
          </div>

          <!-- Thumbnail album nhiều ảnh -->
          <div class="flex flex-wrap items-center gap-2">
            <div
              v-for="(img, idx) in images"
              :key="idx"
              @click="activePreviewIndex = idx"
              :class="[
                'relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer border-2 transition',
                activePreviewIndex === idx ? 'border-amber-500' : 'border-transparent opacity-75 hover:opacity-100',
              ]">
              <img :src="img" :class="['w-full h-full object-cover', getEffectFilterClass(imageEffect)]" />
              <button
                v-if="images.length > 0"
                type="button"
                @click.stop="removeImage(idx)"
                class="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] flex items-center justify-center">
                ×
              </button>
            </div>
          </div>

          <!-- Nút tải ảnh hoặc video ngắn từ máy tính -->
          <label
            class="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-amber-500 p-4 cursor-pointer text-center transition">
            <input type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple class="hidden" @change="handleFileUpload" :disabled="uploading" />
            <UIcon :name="uploading ? 'i-svg-spinners-90-ring-with-bg' : 'i-iconamoon-sign-plus-bold'" size="22" class="mb-1 text-amber-500" />
            <span class="text-xs font-bold">{{ uploading ? 'Đang tải lên Supabase...' : 'Chọn ảnh hoặc video ngắn từ máy' }}</span>
            <span class="text-[11px] text-neutral-500 mt-0.5">Hỗ trợ JPG, PNG, WebP và Video MP4/WebM</span>
          </label>

          <!-- Video ngắn URL (MP4 / WebM) kiểu Pinterest -->
          <div class="space-y-1">
            <label class="block text-xs font-bold text-neutral-600 dark:text-neutral-300">Video ngắn (tuỳ chọn · Link MP4 / WebM)</label>
            <div class="flex gap-2">
              <input
                v-model="videoUrl"
                type="url"
                placeholder="Dán link video ngắn .mp4 / .webm hoặc tải từ máy..."
                class="flex-1 h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 outline-none text-xs" />
              <button
                v-if="videoUrl"
                type="button"
                @click="videoUrl = ''"
                class="px-3 h-10 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                Xoá
              </button>
            </div>
          </div>

          <!-- Hoặc dán URL ảnh -->
          <div class="flex gap-2">
            <input
              v-model="urlInput"
              type="url"
              placeholder="Hoặc dán link URL ảnh bạn tự kiếm..."
              class="flex-1 h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 outline-none text-xs" />
            <button
              type="button"
              @click="addImageUrl"
              class="px-3.5 h-10 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-xs font-bold">
              Thêm URL
            </button>
          </div>

          <!-- Hiệu ứng ảnh -->
          <div>
            <label class="block text-xs font-bold mb-2 text-neutral-600 dark:text-neutral-300">Hiệu ứng ảnh (Effect)</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="eff in IMAGE_EFFECTS"
                :key="eff.id"
                type="button"
                @click="imageEffect = eff.id"
                :class="[
                  'px-2.5 py-2 rounded-xl text-xs font-bold border transition text-center',
                  imageEffect === eff.id
                    ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800',
                ]">
                {{ eff.label }}
              </button>
            </div>
          </div>
        </div>

        <!-- Cột phải: Thông tin địa điểm -->
        <div class="lg:col-span-7 space-y-4">
          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">Tiêu đề ghim</label>
            <input
              v-model="title"
              type="text"
              required
              placeholder="Ví dụ: Săn mây sáng sớm ở Cao Bằng"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">Tỉnh / Thành phố (34 tỉnh)</label>
              <select v-model="province" class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm">
                <option v-for="item in allProvinces" :key="item.province" :value="item.province">
                  {{ item.province }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">Vùng miền (tự khớp)</label>
              <input
                v-model="region"
                type="text"
                readonly
                class="w-full h-11 px-4 rounded-2xl bg-neutral-100/70 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300 outline-none text-sm" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">Tab hiển thị trên trang chủ</label>
            <select v-model="category" class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm">
              <option v-for="cat in POST_CATEGORIES" :key="cat.key" :value="cat.key">
                {{ cat.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">Mô tả chi tiết (tuỳ chọn)</label>
            <textarea
              v-model="description"
              rows="5"
              placeholder="Ghi chú điểm đẹp, góc chụp, thời điểm ghé thăm hoặc trải nghiệm văn hoá..."
              class="w-full p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm"></textarea>
          </div>

          <div v-if="errorMsg" class="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-medium">
            {{ errorMsg }}
          </div>

          <button
            type="submit"
            :disabled="submitting"
            class="w-full h-12 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white font-bold text-sm transition active:scale-[0.99]">
            {{ submitting ? 'Đang lưu...' : editId ? 'Cập nhật bài ghim' : 'Đăng bài lên VINALENS' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
