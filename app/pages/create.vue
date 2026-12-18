<!--app/pages/create.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';
import {
  IMAGE_EFFECTS,
  FRAME_RATIO_OPTIONS,
  getEffectFilterClass,
  getFrameAspectClass,
  getFrameMediaStyle,
  parsePostFrameConfig,
  serializePostFrameConfig,
  type PostFrameRatio,
  type PostFrameFit,
} from '~/utils/imageEffects';
import { useAccountRole } from '~/composables/useAccountRole';
import { POST_CATEGORIES } from '~~/shared/constants/categories';
import { localizeRegionName } from '~/utils/localeFormat';

const { locale, t } = useI18n();
useHead(() => ({ title: t('create_page.page_title') }));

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
const frameRatio = ref<PostFrameRatio>('auto');
const frameFit = ref<PostFrameFit>('cover');
const focalX = ref(50);
const focalY = ref(50);
const frameZoom = ref(100);
const isPanning = ref(false);
let panStart = { clientX: 0, clientY: 0, startX: 50, startY: 50 };

const serializedEffect = computed(() =>
  serializePostFrameConfig({
    effectId: imageEffect.value,
    ratio: frameRatio.value,
    fit: frameFit.value,
    x: focalX.value,
    y: focalY.value,
    zoom: frameZoom.value,
  })
);

const resetFramePosition = () => {
  focalX.value = 50;
  focalY.value = 50;
  frameZoom.value = 100;
};

const onPreviewPointerDown = (e: PointerEvent) => {
  if (frameRatio.value === 'auto' || frameFit.value !== 'cover') return;
  const target = e.target as HTMLElement | null;
  if (target?.tagName === 'BUTTON') return;
  isPanning.value = true;
  panStart = { clientX: e.clientX, clientY: e.clientY, startX: focalX.value, startY: focalY.value };
  (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
};

const onPreviewPointerMove = (e: PointerEvent) => {
  if (!isPanning.value) return;
  const box = e.currentTarget as HTMLElement;
  const w = Math.max(1, box.clientWidth);
  const h = Math.max(1, box.clientHeight);
  const dx = ((e.clientX - panStart.clientX) / w) * 100;
  const dy = ((e.clientY - panStart.clientY) / h) * 100;
  focalX.value = Math.round(Math.min(100, Math.max(0, panStart.startX - dx)));
  focalY.value = Math.round(Math.min(100, Math.max(0, panStart.startY - dy)));
};

const onPreviewPointerUp = () => {
  isPanning.value = false;
};

const images = ref<string[]>([]);
const videoUrl = ref('');
const urlInput = ref('');
const description = ref('');
const activePreviewIndex = ref(0);

const uploading = ref(false);
const isDragging = ref(false);
let dragCounter = 0;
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

watch([title, images, videoUrl], () => {
  if (errorMsg.value) errorMsg.value = '';
}, { deep: true });

onMounted(async () => {
  await refreshRoleAndAdmin(true);
  const { data: adminFlag } = await supabase.rpc('is_admin');
  isAdmin.value = Boolean(adminFlag);

  try {
    const bizQuery = isAdmin.value ? { all: '1' } : { mine: '1' };
    const bizRes: any = await $fetch('/api/businesses', { query: bizQuery });
    myBusinesses.value = bizRes?.businesses || [];
    if (!editId.value && !businessId.value && !isAdmin.value && myBusinesses.value.length === 1) {
      businessId.value = myBusinesses.value[0].id;
      if (!route.query.province && myBusinesses.value[0].province) {
        province.value = myBusinesses.value[0].province;
      }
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
      const parsedCfg = parsePostFrameConfig(data.image_effect);
      imageEffect.value = parsedCfg.effectId;
      frameRatio.value = parsedCfg.ratio;
      frameFit.value = parsedCfg.fit;
      focalX.value = parsedCfg.x;
      focalY.value = parsedCfg.y;
      frameZoom.value = parsedCfg.zoom;
      videoUrl.value = data.video_url || '';
      businessId.value = data.business_id || null;
      const loadedImgs = Array.isArray(data.images) && data.images.length > 0 ? data.images : [data.image_url];
      images.value = loadedImgs.filter(Boolean);
    }
  }
});

const captureVideoPosterBlob = (file: File): Promise<Blob | null> =>
  new Promise((resolve) => {
    try {
      const tempUrl = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.muted = true;
      vid.playsInline = true;
      vid.src = tempUrl;
      const cleanup = () => URL.revokeObjectURL(tempUrl);
      vid.onloadeddata = () => {
        vid.currentTime = Math.min(0.5, (vid.duration || 1) * 0.1);
      };
      vid.onseeked = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = vid.videoWidth || 720;
          canvas.height = vid.videoHeight || 720;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            resolve(null);
            return;
          }
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              cleanup();
              resolve(blob);
            },
            'image/jpeg',
            0.86
          );
        } catch {
          cleanup();
          resolve(null);
        }
      };
      vid.onerror = () => {
        cleanup();
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });

const uploadFiles = async (rawFiles: FileList | File[]) => {
  const list = Array.from(rawFiles || []).filter(
    (f) =>
      f.type.startsWith('image/') ||
      f.type.startsWith('video/') ||
      /\.(jpe?g|png|webp|gif|avif|mp4|webm|mov)$/i.test(f.name)
  );
  if (!list.length || !userId.value) return;

  uploading.value = true;
  errorMsg.value = '';
  const uploadedUrls: string[] = [];

  try {
    for (const file of list) {
      const ext = file.name.split('.').pop()?.toLowerCase() || (file.type.startsWith('video/') ? 'mp4' : 'jpg');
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
          // Tự trích xuất ảnh bìa khung hình thật của video nếu người dùng chưa tải ảnh bìa riêng
          if (!images.value.length && !uploadedUrls.length) {
            const posterBlob = await captureVideoPosterBlob(file);
            if (posterBlob) {
              const posterPath = `${userId.value}/${Date.now()}-poster.jpg`;
              const { error: pErr } = await supabase.storage.from('post-images').upload(posterPath, posterBlob, {
                contentType: 'image/jpeg',
                cacheControl: '3600',
              });
              if (!pErr) {
                const { data: pPub } = supabase.storage.from('post-images').getPublicUrl(posterPath);
                if (pPub?.publicUrl) uploadedUrls.push(pPub.publicUrl);
              }
            }
          }
          push.success('Đã tải video ngắn lên kho lưu trữ!');
        } else {
          uploadedUrls.push(pub.publicUrl);
        }
      }
    }

    if (uploadedUrls.length > 0) {
      images.value = [...images.value, ...uploadedUrls];
      activePreviewIndex.value = images.value.length - uploadedUrls.length;
      if (!videoUrl.value) {
        push.success(`Đã tải lên ${uploadedUrls.length} ảnh thành công!`);
      }
    }
  } catch (err: any) {
    errorMsg.value =
      err?.message || 'Không thể tải tệp lên kho lưu trữ (dung lượng tối đa 50MB hoặc dán đường dẫn bên dưới).';
  } finally {
    uploading.value = false;
  }
};

const handleFileUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (input.files && input.files.length) {
    await uploadFiles(input.files);
  }
  input.value = '';
};

const onDragEnter = (e: DragEvent) => {
  if (!e.dataTransfer?.types?.includes('Files')) return;
  dragCounter++;
  isDragging.value = true;
};

const onDragLeave = () => {
  dragCounter = Math.max(0, dragCounter - 1);
  if (dragCounter === 0) isDragging.value = false;
};

const onDropFiles = async (e: DragEvent) => {
  dragCounter = 0;
  isDragging.value = false;
  if (uploading.value) return;
  const droppedFiles = e.dataTransfer?.files;
  if (droppedFiles && droppedFiles.length) {
    await uploadFiles(droppedFiles);
  }
};

const onWindowPaste = async (e: ClipboardEvent) => {
  if (uploading.value || !canPublish.value) return;
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
  const items = Array.from(e.clipboardData?.items || []);
  const files = items
    .filter((it) => it.kind === 'file' && (it.type.startsWith('image/') || it.type.startsWith('video/')))
    .map((it) => it.getAsFile())
    .filter((f): f is File => Boolean(f));
  if (files.length) {
    e.preventDefault();
    await uploadFiles(files);
  }
};

onMounted(() => {
  window.addEventListener('paste', onWindowPaste);
});

onBeforeUnmount(() => {
  window.removeEventListener('paste', onWindowPaste);
});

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
      image_effect: serializedEffect.value,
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
        {{ $t('create_page.restricted_badge') }}
      </span>
      <h1 class="text-2xl font-black text-neutral-900 dark:text-white">
        {{ $t('create_page.restricted_title') }}
      </h1>
      <p class="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
        {{ $t('create_page.restricted_desc') }}
      </p>
      <div class="flex flex-wrap justify-center gap-3 pt-2">
        <NuxtLink :to="localePath('/')" class="px-5 py-2.5 rounded-full bg-[#f0f0ec] dark:bg-neutral-800 text-sm font-bold text-neutral-800 dark:text-white">
          {{ $t('create_page.back_explore') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/b2b')" class="px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-sm font-bold transition">
          {{ $t('create_page.learn_b2b') }}
        </NuxtLink>
      </div>
    </div>

    <div v-else class="rounded-[32px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 lg:p-8">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 mb-2">
            {{ $t('create_page.protected_badge') }}
          </span>
          <h1 class="text-2xl font-black">{{ editId ? $t('create_page.edit_heading') : $t('create_page.create_heading') }}</h1>
        </div>
        <NuxtLink
          :to="localePath('/manage-posts')"
          class="px-4 py-2 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition">
          {{ $t('create_page.manage_posts_link') }}
        </NuxtLink>
      </div>

      <form @submit.prevent="handleSubmit" novalidate class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 space-y-4">
          <!-- Khung xem trước linh hoạt: Tự động theo tỉ lệ gốc hoặc chọn khung + kéo căn tâm -->
          <div
            @dragenter.prevent="onDragEnter"
            @dragover.prevent
            @dragleave.prevent="onDragLeave"
            @drop.prevent="onDropFiles"
            @pointerdown="onPreviewPointerDown"
            @pointermove="onPreviewPointerMove"
            @pointerup="onPreviewPointerUp"
            @pointercancel="onPreviewPointerUp"
            :class="[
              'relative rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center border-2 transition-all select-none',
              !videoUrl && !images.length
                ? 'min-h-[320px]'
                : frameRatio === 'auto'
                  ? 'min-h-[160px]'
                  : getFrameAspectClass(serializedEffect),
              frameRatio !== 'auto' && frameFit === 'cover' ? 'cursor-grab active:cursor-grabbing' : '',
              isDragging
                ? 'border-[#fbe454] ring-4 ring-[#fbe454]/30 scale-[1.01]'
                : 'border-transparent',
            ]">
            <video
              v-if="videoUrl"
              :src="videoUrl"
              :poster="images[activePreviewIndex] || undefined"
              controls
              muted
              loop
              playsinline
              :style="getFrameMediaStyle(serializedEffect)"
              :class="[
                frameRatio === 'auto'
                  ? 'w-full h-auto max-h-[68vh] object-contain bg-black'
                  : frameFit === 'contain'
                    ? 'w-full h-full object-contain bg-neutral-950'
                    : 'w-full h-full object-cover bg-black',
                getEffectFilterClass(serializedEffect),
              ]" />
            <img
              v-else-if="images[activePreviewIndex]"
              :src="images[activePreviewIndex]"
              alt="Preview"
              draggable="false"
              :style="getFrameMediaStyle(serializedEffect)"
              :class="[
                frameRatio === 'auto'
                  ? 'w-full h-auto max-h-[68vh] object-contain'
                  : frameFit === 'contain'
                    ? 'w-full h-full object-contain bg-neutral-950'
                    : 'w-full h-full object-cover',
                'transition-colors duration-300',
                getEffectFilterClass(serializedEffect),
              ]" />
            <div v-else class="p-6 text-center space-y-2 text-xs text-neutral-500 dark:text-neutral-400">
              <div class="w-12 h-12 mx-auto rounded-full bg-[#54713d]/15 text-[#54713d] dark:text-[#fbe454] flex items-center justify-center text-xl font-black">
                ↑
              </div>
              <p class="font-extrabold text-sm text-neutral-800 dark:text-neutral-100">
                Kéo &amp; thả ảnh hoặc video vào đây
              </p>
              <p>{{ $t('create_page.no_media_yet') }}</p>
              <p class="text-[11px] opacity-80">Hoặc nhấn Ctrl + V để dán nhanh ảnh từ bộ nhớ tạm</p>
            </div>

            <!-- Gợi ý nhỏ khi đang ở chế độ khung cố định + Lấp đầy -->
            <span
              v-if="(videoUrl || images.length) && frameRatio !== 'auto' && frameFit === 'cover'"
              class="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold pointer-events-none whitespace-nowrap">
              ✥ Giữ &amp; kéo chuột để căn vùng hiển thị
            </span>

            <!-- Lớp phủ nổi lên khi người dùng đang rê file vào -->
            <div
              v-if="isDragging"
              class="absolute inset-0 bg-[#1c2b12]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-center p-6 text-white pointer-events-none">
              <div class="w-14 h-14 rounded-full bg-[#fbe454] text-[#1c2b12] flex items-center justify-center text-2xl font-black animate-bounce">
                ↓
              </div>
              <div class="text-base font-black text-[#fbe454]">Thả tệp vào đây để tải lên ngay!</div>
              <div class="text-xs text-white/80">Hỗ trợ thả cùng lúc nhiều ảnh JPG, PNG, WebP hoặc video MP4, WebM</div>
            </div>

            <!-- Lớp phủ trạng thái đang tải -->
            <div
              v-if="uploading"
              class="absolute inset-0 bg-black/65 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white pointer-events-none">
              <UIcon name="i-svg-spinners-90-ring-with-bg" size="30" class="text-[#fbe454]" />
              <span class="text-xs font-extrabold">{{ $t('create_page.uploading_supabase') }}</span>
            </div>

            <span v-if="images.length > 1" class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-xs font-bold">
              {{ activePreviewIndex + 1 }}/{{ images.length }}
            </span>
          </div>

          <!-- THANH CHỈNH TỈ LỆ KHUNG HÌNH & CĂN GÓC LINH HOẠT -->
          <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 p-3.5 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-neutral-800 dark:text-neutral-100">
                Khung hiển thị bài đăng
              </span>
              <button
                v-if="frameRatio !== 'auto' || frameZoom !== 100 || focalX !== 50 || focalY !== 50"
                type="button"
                @click="frameRatio = 'auto'; frameFit = 'cover'; resetFramePosition()"
                class="text-[11px] font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
                Đặt lại tỉ lệ gốc
              </button>
            </div>

            <!-- Chọn tỉ lệ khung -->
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="opt in FRAME_RATIO_OPTIONS"
                :key="opt.id"
                type="button"
                @click="frameRatio = opt.id"
                :class="[
                  'px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition',
                  frameRatio === opt.id
                    ? 'bg-[#54713d] text-white shadow-xs'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:border-[#54713d]',
                ]">
                {{ locale === 'en' ? opt.labelEn : opt.label }}
              </button>
            </div>

            <!-- Khi chọn khung cố định: cho phép chọn Vừa trọn không cắt viền (Fit) hoặc Lấp đầy + Phóng/Kéo tâm -->
            <div v-if="frameRatio !== 'auto'" class="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/10">
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  @click="frameFit = 'contain'; resetFramePosition()"
                  :class="[
                    'py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold transition',
                    frameFit === 'contain'
                      ? 'bg-[#fbe454] text-[#1c2b12]'
                      : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700',
                  ]">
                  Vừa trọn (Không cắt chữ)
                </button>
                <button
                  type="button"
                  @click="frameFit = 'cover'"
                  :class="[
                    'py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold transition',
                    frameFit === 'cover'
                      ? 'bg-[#fbe454] text-[#1c2b12]'
                      : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700',
                  ]">
                  Lấp đầy (Kéo căn tâm)
                </button>
              </div>

              <div class="flex items-center gap-2.5 text-[11px]">
                <span class="font-bold text-neutral-500 whitespace-nowrap">Phóng to:</span>
                <input
                  v-model.number="frameZoom"
                  type="range"
                  min="100"
                  max="180"
                  step="2"
                  class="flex-1 accent-[#54713d]" />
                <span class="font-extrabold text-neutral-700 dark:text-neutral-200 w-10 text-right">{{ frameZoom }}%</span>
              </div>
            </div>
          </div>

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

          <!-- Vùng Kéo & Thả kiêm bấm chọn tệp -->
          <label
            @dragenter.prevent="onDragEnter"
            @dragover.prevent
            @dragleave.prevent="onDragLeave"
            @drop.prevent="onDropFiles"
            :class="[
              'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 cursor-pointer text-center transition-all',
              isDragging
                ? 'border-[#fbe454] bg-[#fbe454]/15 scale-[1.01]'
                : 'border-neutral-300 dark:border-neutral-700 hover:border-[#54713d] dark:hover:border-[#fbe454] hover:bg-neutral-50 dark:hover:bg-neutral-800/60',
            ]">
            <input type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple class="hidden" @change="handleFileUpload" :disabled="uploading" />
            <UIcon :name="uploading ? 'i-svg-spinners-90-ring-with-bg' : 'i-iconamoon-cloud-upload-fill'" size="26" class="mb-1.5 text-[#54713d] dark:text-[#fbe454]" />
            <span class="text-xs sm:text-sm font-extrabold text-neutral-900 dark:text-white">
              {{
                uploading
                  ? $t('create_page.uploading_supabase')
                  : isDragging
                    ? 'Thả ảnh / video vào đây!'
                    : 'Kéo & thả ảnh hoặc video vào đây (hoặc bấm để chọn)'
              }}
            </span>
            <span class="text-[11px] text-neutral-500 mt-1">
              Hỗ trợ JPG, PNG, WebP và video ngắn MP4, WebM (tối đa 50MB) · Dán nhanh bằng Ctrl + V
            </span>
          </label>

          <div class="space-y-1">
            <label class="block text-xs font-bold text-neutral-600 dark:text-neutral-300">{{ $t('create_page.video_label') }}</label>
            <div class="flex gap-2">
              <input
                v-model="videoUrl"
                type="url"
                :placeholder="$t('create_page.video_placeholder')"
                class="flex-1 h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 outline-none text-xs" />
              <button
                v-if="videoUrl"
                type="button"
                @click="videoUrl = ''"
                class="px-3 h-10 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                {{ $t('general.delete') }}
              </button>
            </div>
          </div>

          <div class="flex gap-2">
            <input
              v-model="urlInput"
              type="url"
              :placeholder="$t('create_page.image_url_placeholder')"
              class="flex-1 h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 outline-none text-xs" />
            <button
              type="button"
              @click="addImageUrl"
              class="px-3.5 h-10 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 text-xs font-bold">
              {{ $t('create_page.add_url') }}
            </button>
          </div>

          <div>
            <label class="block text-xs font-bold mb-2 text-neutral-600 dark:text-neutral-300">{{ $t('create_page.effect_label') }}</label>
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
                {{ locale === 'en' ? eff.labelEn : eff.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="lg:col-span-7 space-y-4">
          <!-- Chọn / Hiển thị Trang Doanh nghiệp gắn với bài viết -->
          <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 border border-black/[0.06] dark:border-white/10 p-3.5 space-y-2">
            <label class="block text-xs font-extrabold text-[#54713d] dark:text-[#fbe454] uppercase tracking-wider">
              {{ isAdmin ? 'Quyền Admin · Chọn tư cách đăng bài' : 'Trang Doanh nghiệp của bạn' }}
            </label>
            <select
              v-if="isAdmin || myBusinesses.length > 1"
              v-model="businessId"
              class="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 outline-none text-xs font-bold">
              <option v-if="isAdmin" :value="null">VINALENS Editorial (Bài biên tập Admin)</option>
              <option v-for="b in myBusinesses" :key="b.id" :value="b.id">
                SME: {{ b.name }} ({{ b.province }})
              </option>
            </select>
            <div v-else-if="myBusinesses.length === 1" class="flex items-center justify-between gap-2 text-xs">
              <div class="flex items-center gap-2.5 min-w-0">
                <img
                  v-if="myBusinesses[0].logo_url || myBusinesses[0].cover_url"
                  :src="myBusinesses[0].logo_url || myBusinesses[0].cover_url"
                  :alt="myBusinesses[0].name"
                  class="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                <div class="min-w-0">
                  <div class="font-extrabold text-neutral-900 dark:text-white truncate">{{ myBusinesses[0].name }}</div>
                  <div class="text-[11px] text-neutral-500 truncate">{{ myBusinesses[0].province }} · Tự động gắn vào Page doanh nghiệp</div>
                </div>
              </div>
              <NuxtLink
                :to="localePath(`/business/${myBusinesses[0].slug}`)"
                class="px-3 py-1 rounded-full bg-[#54713d]/15 text-[#54713d] dark:text-[#fbe454] font-bold whitespace-nowrap hover:underline">
                Xem Page →
              </NuxtLink>
            </div>
            <div v-else class="flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-300">
              <span>Tài khoản của bạn chưa có Trang hồ sơ SME.</span>
              <NuxtLink :to="localePath('/business/onboarding')" class="font-extrabold text-[#54713d] dark:text-[#fbe454] hover:underline">
                + Tạo Page SME →
              </NuxtLink>
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('create_page.pin_title_label') }}</label>
            <input
              v-model="title"
              type="text"
              required
              :placeholder="$t('create_page.pin_title_ph')"
              class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('create_page.province_label') }}</label>
              <select v-model="province" class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm">
                <option v-for="item in allProvinces" :key="item.province" :value="item.province">
                  {{ item.province }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('create_page.region_label') }}</label>
              <input
                :value="localizeRegionName(region, locale)"
                type="text"
                readonly
                class="w-full h-11 px-4 rounded-2xl bg-neutral-100/70 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300 outline-none text-sm" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('create_page.category_label') }}</label>
            <select v-model="category" class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm">
              <option v-for="cat in POST_CATEGORIES" :key="cat.key" :value="cat.key">
                {{ locale === 'en' ? cat.labelEn : cat.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('create_page.desc_label') }}</label>
            <textarea
              v-model="description"
              rows="5"
              :placeholder="$t('create_page.desc_ph')"
              class="w-full p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none text-sm"></textarea>
          </div>

          <div v-if="errorMsg" class="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-medium">
            {{ errorMsg }}
          </div>

          <button
            type="submit"
            :disabled="submitting"
            class="w-full h-12 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white font-bold text-sm transition active:scale-[0.99]">
            {{ submitting ? $t('create_page.submitting') : editId ? $t('create_page.update_btn') : $t('create_page.publish_btn') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
