<!--app/pages/create.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';
import { IMAGE_EFFECTS, getEffectFilterClass } from '~/utils/imageEffects';
import { useAccountRole } from '~/composables/useAccountRole';

useHead({ title: 'Đăng ảnh & Quản lý bài ghim' });

const supabase = useSupabaseClient<any>();
const user = useSupabaseUser();
const session = useSupabaseSession();
const route = useRoute();
const localePath = useLocalePath();
const { canPublish } = useAccountRole();

const userId = computed(() => user.value?.sub || session.value?.user?.id || null);
const editId = computed(() => (route.query.edit ? Number(route.query.edit) : null));

const title = ref('');
const province = ref(route.query.province?.toString() || 'Hà Nội');
const region = ref(route.query.region?.toString() || 'Đồng bằng sông Hồng');
const category = ref<'for-you' | 'van-hoa' | 'su-kien'>('for-you');
const imageEffect = ref('none');
const images = ref<string[]>(['/images/provinces/tuyen-quang-02.jpg']);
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
  const { data: adminFlag } = await supabase.rpc('is_admin');
  isAdmin.value = Boolean(adminFlag);

  if (editId.value) {
    const { data } = await supabase.from('posts').select('*').eq('id', editId.value).maybeSingle();
    if (data) {
      title.value = data.title;
      province.value = data.province || data.location;
      region.value = data.region;
      category.value = data.category;
      description.value = data.description;
      imageEffect.value = data.image_effect || 'none';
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
      const filePath = `${userId.value}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from('post-images').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (error) throw error;

      const { data: pub } = supabase.storage.from('post-images').getPublicUrl(filePath);
      if (pub?.publicUrl) {
        uploadedUrls.push(pub.publicUrl);
      }
    }

    if (uploadedUrls.length > 0) {
      const onlyPlaceholder = images.value.length === 1 && images.value[0]?.startsWith('/images/');
      images.value = onlyPlaceholder ? uploadedUrls : [...images.value, ...uploadedUrls];
      activePreviewIndex.value = 0;
      push.success(`Đã tải lên ${uploadedUrls.length} ảnh lên Supabase Storage!`);
    }
  } catch (err: any) {
    errorMsg.value =
      err?.message || 'Chưa tạo bucket Storage "post-images" trên Supabase hoặc file vượt quá 5MB. Bạn vẫn có thể dán URL ảnh bên dưới!';
  } finally {
    uploading.value = false;
    input.value = '';
  }
};

const addImageUrl = () => {
  const val = urlInput.value.trim();
  if (!val) return;
  const onlyPlaceholder = images.value.length === 1 && images.value[0]?.startsWith('/images/');
  images.value = onlyPlaceholder ? [val] : [...images.value, val];
  urlInput.value = '';
  activePreviewIndex.value = images.value.length - 1;
};

const removeImage = (idx: number) => {
  if (images.value.length <= 1) return;
  images.value.splice(idx, 1);
  if (activePreviewIndex.value >= images.value.length) {
    activePreviewIndex.value = Math.max(0, images.value.length - 1);
  }
};

const toSlug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') +
  '-' +
  Date.now().toString().slice(-4);

const handleSubmit = async () => {
  errorMsg.value = '';
  if (!userId.value) {
    await navigateTo(localePath('/login'));
    return;
  }
  if (!canPublish.value) {
    errorMsg.value = 'Tài khoản Khách du lịch chỉ được xem, lưu & bình luận — không được đăng content mới.';
    push.error(errorMsg.value);
    return;
  }

  submitting.value = true;
  try {
    const coverImage = images.value[0] || '/images/provinces/tuyen-quang-02.jpg';
    const authorName =
      (user.value as any)?.user_metadata?.display_name ||
      session.value?.user?.user_metadata?.display_name ||
      (user.value as any)?.email?.split('@')[0] ||
      'Thành viên VINALENS';

    if (editId.value) {
      let query = supabase
        .from('posts')
        .update({
          title: title.value.trim(),
          location: province.value,
          province: province.value,
          region: region.value,
          category: category.value,
          image_url: coverImage,
          images: images.value,
          image_effect: imageEffect.value,
          description: description.value.trim(),
        })
        .eq('id', editId.value);

      if (!isAdmin.value && userId.value) {
        query = query.eq('user_id', userId.value);
      }

      const { error } = await query;

      if (error) throw error;
      push.success('Đã cập nhật bài đăng thành công!');
      await navigateTo(localePath('/settings'));
    } else {
      const slug = toSlug(title.value);
      const { error } = await supabase.from('posts').insert({
        user_id: userId.value,
        title: title.value.trim(),
        slug,
        location: province.value,
        province: province.value,
        region: region.value,
        category: category.value,
        image_url: coverImage,
        images: images.value,
        image_effect: imageEffect.value,
        author_name: authorName,
        description: description.value.trim(),
      });

      if (error) throw error;
      push.success('Đăng bài mới thành công!');
      await navigateTo(localePath(`/product/${slug}`));
    }
  } catch (err: any) {
    errorMsg.value = err?.message || 'Không thể lưu bài viết. Hãy kiểm tra lại quyền hoặc cấu trúc bảng.';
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
          :to="localePath('/settings')"
          class="px-4 py-2 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition">
          Quản lý các bài đã đăng →
        </NuxtLink>
      </div>

      <form @submit.prevent="handleSubmit" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Cột trái: Upload ảnh, Album nhiều ảnh, Hiệu ứng -->
        <div class="lg:col-span-5 space-y-4">
          <div class="relative rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 aspect-[3/4]">
            <img
              :src="images[activePreviewIndex] || '/images/provinces/tuyen-quang-02.jpg'"
              alt="Xem trước"
              :class="['w-full h-full object-cover transition-all duration-300', getEffectFilterClass(imageEffect)]" />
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
                v-if="images.length > 1"
                type="button"
                @click.stop="removeImage(idx)"
                class="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] flex items-center justify-center">
                ×
              </button>
            </div>
          </div>

          <!-- Nút tải ảnh từ máy tính -->
          <label
            class="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-amber-500 p-4 cursor-pointer text-center transition">
            <input type="file" accept="image/*" multiple class="hidden" @change="handleFileUpload" :disabled="uploading" />
            <UIcon :name="uploading ? 'i-svg-spinners-90-ring-with-bg' : 'i-iconamoon-sign-plus-bold'" size="22" class="mb-1 text-amber-500" />
            <span class="text-xs font-bold">{{ uploading ? 'Đang tải ảnh lên Supabase...' : 'Chọn 1 hoặc nhiều ảnh từ máy của bạn' }}</span>
            <span class="text-[11px] text-neutral-500 mt-0.5">Hỗ trợ JPG, PNG, WebP (tối đa 5MB/ảnh)</span>
          </label>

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
              <option value="for-you">FOR YOU (Khám phá)</option>
              <option value="van-hoa">Bản tin văn hoá</option>
              <option value="su-kien">Sự kiện nổi bật</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">Mô tả chi tiết</label>
            <textarea
              v-model="description"
              rows="5"
              required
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
