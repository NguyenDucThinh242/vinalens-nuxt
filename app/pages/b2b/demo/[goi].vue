<!--app/pages/b2b/demo/[goi].vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { findB2BPackage } from '~/data/b2bPackages';

const route = useRoute();
const localePath = useLocalePath();
const { locale } = useI18n();
const { isAdmin } = useAccountRole();
const {
  demoBannerImage,
  loadB2BConfig,
  getPackageImage,
  uploadAdminB2BImage,
  setPackageImage,
  setDemoBannerImage,
} = useB2BShowcaseConfig();

const pkg = computed(() => findB2BPackage(String(route.params.goi || ''), locale.value));

useHead(() => ({
  title: pkg.value ? `Gói ${pkg.value.code} · ${pkg.value.name} | VINALENS B2B` : 'VINALENS B2B',
}));

onMounted(() => {
  loadB2BConfig();
});

const pkgImgInputRef = ref<HTMLInputElement | null>(null);
const demoBtnInputRef = ref<HTMLInputElement | null>(null);
const uploadingPkgImg = ref(false);
const uploadingDemoBtn = ref(false);

const onPickPkgImg = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !pkg.value) return;
  uploadingPkgImg.value = true;
  try {
    const url = await uploadAdminB2BImage(file);
    await setPackageImage(pkg.value.slug, url);
    push.success('Đã cập nhật ảnh gói giải pháp!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh gói lên.');
  } finally {
    uploadingPkgImg.value = false;
  }
};

const onPickDemoBtnImg = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  uploadingDemoBtn.value = true;
  try {
    const url = await uploadAdminB2BImage(file);
    await setDemoBannerImage(url);
    push.success('Đã cập nhật ảnh nút Demo sản phẩm!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh lên.');
  } finally {
    uploadingDemoBtn.value = false;
  }
};

const cleanMetricLabel = (label: string) => label.replace(/\s*\(mẫu\)\s*/gi, '').replace(/\s*\(sample\)\s*/gi, '');
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 lg:px-8 py-6 pb-16 space-y-6">
    <!-- Top bar: Quay lại -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#181916]/12 dark:border-white/12 pb-3">
      <NuxtLink
        :to="localePath('/b2b#packages')"
        class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#181916] dark:text-neutral-200 hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition">
        <span>← {{ $t('general.go_back') }}</span>
      </NuxtLink>

      <NuxtLink
        v-if="pkg"
        :to="localePath({ path: '/b2b', query: { pkg: pkg.slug }, hash: '#brief-form' })"
        class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#4e6b38] dark:text-[#fbe454] hover:text-[#181916] dark:hover:text-white transition">
        <span>{{ pkg.cta }}</span>
        <span aria-hidden="true">↗</span>
      </NuxtLink>
    </div>

    <!-- Missing package fallback -->
    <div
      v-if="!pkg"
      class="rounded-3xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-10 text-center space-y-4">
      <h1 class="text-xl font-extrabold text-neutral-900 dark:text-white">{{ $t('b2b.demo_not_found') }}</h1>
      <NuxtLink
        :to="localePath('/b2b')"
        class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#54713d] text-white text-sm font-bold">
        <span>{{ $t('b2b.back_to_packages') }}</span>
      </NuxtLink>
    </div>

    <!-- Chi tiết gói & Khung Demo Sản Phẩm Thực Tế (không còn phần Ví dụ minh hoạ) -->
    <template v-else>
      <!-- Hero card của gói kiểu Agency Split góc vuông 0px -->
      <section class="relative overflow-hidden rounded-none bg-[#0f140d] text-white border border-white/12">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-5">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-widest text-[#fbe454]">
                <span>{{ pkg.code }} / {{ pkg.tier }}</span>
                <span>—</span>
                <span class="text-white">{{ pkg.price }} {{ pkg.priceUnit || '' }}</span>
              </div>
              <h1 class="text-2xl sm:text-4xl font-bold uppercase tracking-tight leading-tight">
                Gói {{ pkg.code }} · {{ pkg.name }}
              </h1>
              <div class="h-[1px] w-full bg-[#fbe454]/45" />
              <p class="text-sm sm:text-base text-[#cfcfcf] leading-relaxed">
                {{ pkg.tagline }}
              </p>
            </div>

            <div class="pt-3 border-t border-white/15">
              <div class="text-xs uppercase tracking-widest font-bold text-[#fbe454] mb-3">
                {{ $t('b2b.demo_deliverables') }}
              </div>
              <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-white/90">
                <li v-for="(item, idx) in pkg.deliverables" :key="idx" class="flex items-start gap-2">
                  <span class="text-[#fbe454] font-bold">—</span>
                  <span class="leading-relaxed">{{ item }}</span>
                </li>
              </ul>
            </div>
          </div>

          <div class="lg:col-span-5 relative min-h-[260px]">
            <img :src="getPackageImage(pkg.slug, pkg.image)" :alt="pkg.name" class="w-full h-full object-cover block" />

            <!-- Admin đổi ảnh gói -->
            <template v-if="isAdmin">
              <input ref="pkgImgInputRef" type="file" accept="image/*" class="hidden" @change="onPickPkgImg" />
              <button
                type="button"
                :disabled="uploadingPkgImg"
                @click="pkgImgInputRef?.click()"
                class="absolute top-3 right-3 z-10 px-3 py-1.5 bg-black/80 hover:bg-[#fbe454] text-white hover:text-[#181916] text-xs font-bold uppercase tracking-wider transition">
                {{ uploadingPkgImg ? 'Đang tải...' : '📷 Đổi ảnh gói' }}
              </button>
            </template>
          </div>
        </div>
      </section>

      <!-- KHUNG PORTFOLIO / DEMO SẢN PHẨM THỰC TẾ CỦA SMES kiểu SHOWREELS 5bitagency (0px sharp frame) -->
      <section class="space-y-4 pt-2">
        <div class="flex items-center gap-4">
          <h2 class="text-base sm:text-xl font-bold uppercase tracking-wide whitespace-nowrap">
            <span class="text-[#4e6b38] dark:text-[#fbe454]">SHOWREELS</span>
            <span class="text-[#181916] dark:text-white ml-1.5">· NƠI DEMO SẢN PHẨM SMEs</span>
          </h2>
          <div class="h-[1px] flex-1 bg-[#4e6b38] dark:bg-[#fbe454]/60" />
        </div>

        <div class="relative group rounded-none overflow-hidden border border-[#181916]/15 dark:border-white/15 hover:border-[#4e6b38] dark:hover:border-[#fbe454] bg-[#0f140d] transition-colors">
          <NuxtLink
            :to="localePath('/b2b/showcase')"
            class="block relative h-52 sm:h-68 lg:h-[280px] w-full cursor-pointer">
            <img
              :src="demoBannerImage"
              alt="VINALENS Ninh Bình — Xem toàn bộ sản phẩm Demo SMEs"
              class="w-full h-full object-cover object-[center_43%] vl-photo-zoom block" />
            <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent px-5 py-4 flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-semibold uppercase tracking-wider text-white/90">
                Tổng hợp bài đăng hình ảnh &amp; video thực tế của 5 SMEs Ninh Bình
              </span>
              <span class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#fbe454] group-hover:text-white transition-colors">
                MỞ PORTFOLIO DEMO SMES ↗
              </span>
            </div>
          </NuxtLink>

          <template v-if="isAdmin">
            <input ref="demoBtnInputRef" type="file" accept="image/*" class="hidden" @change="onPickDemoBtnImg" />
            <button
              type="button"
              :disabled="uploadingDemoBtn"
              @click.stop.prevent="demoBtnInputRef?.click()"
              class="absolute top-3 right-3 z-10 px-3 py-1.5 bg-black/80 hover:bg-[#fbe454] text-white hover:text-[#181916] text-xs font-bold uppercase tracking-wider transition">
              {{ uploadingDemoBtn ? 'Đang tải...' : '📷 Đổi ảnh nút Demo' }}
            </button>
          </template>
        </div>
      </section>

      <!-- Hạng mục bàn giao Video / Media & Chỉ số gói -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
          <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-film" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
            <span>{{ $t('b2b.demo_section_media') }}</span>
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div
              v-for="scene in pkg.demo.videoDeliverables"
              :key="scene.timecode"
              class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="px-2.5 py-0.5 rounded-full bg-[#54713d] text-white text-[11px] font-bold">
                  {{ scene.timecode }}
                </span>
                <span class="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">{{ scene.channel }}</span>
              </div>
              <h3 class="text-sm font-extrabold text-neutral-900 dark:text-white">{{ scene.shotTitle }}</h3>
              <p class="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">{{ scene.visualNote }}</p>
            </div>
          </div>
        </div>

        <div class="lg:col-span-5 rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
          <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-chart-bar" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
            <span>Khối lượng &amp; Cam kết bàn giao</span>
          </h2>
          <div class="space-y-3">
            <div
              v-for="metric in pkg.demo.analyticsReport"
              :key="metric.label"
              class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 flex items-center justify-between gap-4">
              <div>
                <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                  {{ cleanMetricLabel(metric.label) }}
                </div>
                <div class="text-xs text-neutral-700 dark:text-neutral-300 mt-1">{{ metric.note }}</div>
              </div>
              <div class="text-xl sm:text-2xl font-black text-[#54713d] dark:text-[#fbe454] flex-shrink-0">
                {{ metric.value }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Story Page & Lộ trình triển khai -->
      <section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4">
          <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-document-text" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
            <span>{{ $t('b2b.demo_section_story') }}</span>
          </h2>
          <div class="space-y-3">
            <div
              v-for="sec in pkg.demo.storyPagePreview"
              :key="sec.label"
              class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] p-4 space-y-1.5">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
                {{ sec.label }}
              </div>
              <h3 class="text-sm font-extrabold text-neutral-900 dark:text-white">{{ sec.headline }}</h3>
              <p class="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">{{ sec.body }}</p>
            </div>
          </div>
        </div>

        <div class="rounded-[28px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#181818] p-6 space-y-4 flex flex-col justify-between">
          <div class="space-y-4">
            <h2 class="text-base sm:text-lg font-extrabold text-neutral-900 dark:text-white flex items-center gap-2">
              <UIcon name="i-heroicons-calendar-days" class="w-5 h-5 text-[#54713d] dark:text-[#fbe454]" />
              <span>{{ $t('b2b.demo_section_roadmap') }}</span>
            </h2>
            <ol class="space-y-2.5">
              <li
                v-for="(step, idx) in pkg.demo.roadmapHighlights"
                :key="idx"
                class="rounded-2xl bg-[#f7f7f2] dark:bg-neutral-900/80 border border-black/[0.06] dark:border-white/[0.06] px-4 py-3 text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200 leading-relaxed">
                {{ step }}
              </li>
            </ol>
          </div>

          <p v-if="pkg.note" class="text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 rounded-xl px-3.5 py-2.5 border border-amber-300/50">
            {{ pkg.note }}
          </p>
        </div>
      </section>

      <!-- Footer actions -->
      <section class="rounded-[28px] bg-gradient-to-r from-[#233318] to-[#54713d] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div class="space-y-1">
          <div class="text-xs font-extrabold uppercase tracking-wider text-[#fbe454]">
            {{ pkg.code }} · {{ pkg.name }} ({{ pkg.price }}{{ pkg.priceUnit ? ` ${pkg.priceUnit}` : '' }})
          </div>
          <h2 class="text-xl sm:text-2xl font-extrabold">{{ pkg.goal }}</h2>
        </div>

        <div class="flex flex-wrap items-center gap-3 flex-shrink-0">
          <NuxtLink
            :to="localePath('/b2b#packages')"
            class="px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition">
            {{ $t('general.go_back') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath({ path: '/b2b', query: { pkg: pkg.slug }, hash: '#brief-form' })"
            class="px-6 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d83a] text-[#1a2613] font-extrabold text-sm shadow transition flex items-center gap-1.5">
            <span>{{ $t('b2b.register_package') }}</span>
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>
