<script setup lang="ts">
import { push } from 'notivue';
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';
import { getLocalizedB2BPackages, findB2BPackage, type B2BPackage } from '~/data/b2bPackages';

const localePath = useLocalePath();
const router = useRouter();
const route = useRoute();
const { locale, t } = useI18n();
const { isAdmin } = useAccountRole();
const {
  demoBannerImage,
  loadB2BConfig,
  getPackageImage,
  uploadAdminB2BImage,
  setPackageImage,
  setDemoBannerImage,
} = useB2BShowcaseConfig();

const pkgFileInputRef = ref<HTMLInputElement | null>(null);
const demoBannerInputRef = ref<HTMLInputElement | null>(null);
const editingPkgSlug = ref<string | null>(null);
const uploadingSlug = ref<string | null>(null);
const uploadingDemoBanner = ref(false);

const openPackageDetail = (slug: string) => {
  router.push(localePath(`/b2b/demo/${slug}`));
};

const triggerChangePkgImage = (slug: string) => {
  editingPkgSlug.value = slug;
  pkgFileInputRef.value?.click();
};

const onPkgFilePicked = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  const slug = editingPkgSlug.value;
  input.value = '';
  if (!file || !slug) return;
  uploadingSlug.value = slug;
  try {
    const url = await uploadAdminB2BImage(file);
    await setPackageImage(slug, url);
    push.success('Đã cập nhật ảnh gói giải pháp!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh gói lên.');
  } finally {
    uploadingSlug.value = null;
    editingPkgSlug.value = null;
  }
};

const onDemoBannerPicked = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  uploadingDemoBanner.value = true;
  try {
    const url = await uploadAdminB2BImage(file);
    await setDemoBannerImage(url);
    push.success('Đã cập nhật ảnh nút Demo sản phẩm!');
  } catch (err: any) {
    push.error(err?.message || 'Không thể tải ảnh lên.');
  } finally {
    uploadingDemoBanner.value = false;
  }
};

useHead(() => ({
  title: t('b2b.page_title'),
}));

const packages = computed<B2BPackage[]>(() => getLocalizedB2BPackages(locale.value));

const allProvinces = VIETNAM_REGIONS.flatMap((r) => r.provinces.map((p) => p.name)).sort((a, b) => a.localeCompare(b, 'vi'));

const briefForm = reactive({
  selectedPackage: '',
  businessName: '',
  province: 'Ninh Bình',
  contact: '',
  goal: '',
});

watch(
  packages,
  (list) => {
    const core = list[2] || list[0];
    if (core && !briefForm.selectedPackage) {
      briefForm.selectedPackage = `${core.code} / ${core.tier} — ${core.name} (${core.price})`;
    }
  },
  { immediate: true }
);

const submittedBrief = ref<string | null>(null);
const copiedToast = ref(false);

function selectPackage(pkg: B2BPackage) {
  briefForm.selectedPackage = `${pkg.code} / ${pkg.tier} — ${pkg.name} (${pkg.price})`;
  if (import.meta.client) {
    document.getElementById('brief-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

onMounted(() => {
  loadB2BConfig();
  const pkgParam = String(route.query.pkg || '').trim();
  if (pkgParam) {
    const found = findB2BPackage(pkgParam, locale.value);
    if (found) {
      selectPackage(found);
    }
  }
});

function submitBrief() {
  const summary =
    locale.value === 'en'
      ? [
          `[VINALENS B2B BRIEF]`,
          `- Package: ${briefForm.selectedPackage}`,
          `- Business / Brand: ${briefForm.businessName || '(Not entered)'}`,
          `- Location: ${briefForm.province}`,
          `- Contact: ${briefForm.contact}`,
          `- Goal / Notes: ${briefForm.goal || 'Requesting roadmap consultation'}`,
        ].join('\n')
      : [
          `[YÊU CẦU TƯ VẤN HỢP TÁC VINALENS B2B]`,
          `- Gói quan tâm: ${briefForm.selectedPackage}`,
          `- Doanh nghiệp / Thương hiệu: ${briefForm.businessName || '(Chưa nhập)'}`,
          `- Địa phương: ${briefForm.province}`,
          `- Liên hệ: ${briefForm.contact}`,
          `- Mục tiêu / Ghi chú: ${briefForm.goal || 'Cần tư vấn lộ trình phù hợp'}`,
        ].join('\n');
  submittedBrief.value = summary;
}

async function copyBrief() {
  if (!submittedBrief.value || !import.meta.client) return;
  try {
    await navigator.clipboard.writeText(submittedBrief.value);
    copiedToast.value = true;
    setTimeout(() => (copiedToast.value = false), 2200);
  } catch {}
}
</script>

<template>
  <div class="min-h-screen bg-[#fbfaf7] dark:bg-[#10120f] text-[#181916] dark:text-[#f4f4ef] pb-16">
    <div class="border-b border-[#181916]/[0.07] dark:border-white/[0.08] bg-[#fbfaf7]/90 dark:bg-[#10120f]/90 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
        <div class="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 font-bold overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
          <a href="#packages" class="flex-shrink-0 px-3.5 py-1.5 rounded-full bg-[#54713d] text-white transition hover:bg-[#435c30] whitespace-nowrap">
            {{ $t('b2b.nav_packages') }}
          </a>
          <a href="#about-us" class="flex-shrink-0 px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition whitespace-nowrap">
            {{ $t('b2b.nav_about') }}
          </a>
          <a href="#journey" class="flex-shrink-0 px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition whitespace-nowrap">
            {{ $t('b2b.nav_journey') }}
          </a>
        </div>
        <div class="flex items-center justify-between sm:justify-end gap-2">
          <NuxtLink
            :to="localePath('/')"
            class="px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-[#54713d] dark:hover:text-[#fbe454] transition whitespace-nowrap">
            {{ $t('b2b.back_to_feed') }}
          </NuxtLink>
          <a
            href="#brief-form"
            class="px-3.5 py-1.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold transition active:scale-95 whitespace-nowrap">
            {{ $t('b2b.send_request_now') }}
          </a>
        </div>
      </div>
    </div>

    <section class="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-8">
      <div class="relative overflow-hidden rounded-[26px] sm:rounded-[34px] bg-[#1f2e16] dark:bg-[#172311] text-white shadow-[0_18px_44px_-16px_rgba(24,25,22,0.34)] ring-1 ring-white/12">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 p-5 sm:p-10 lg:p-12 items-center">
          <div class="lg:col-span-7 space-y-4 sm:space-y-5 vl-hero-enter">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-[#fbe454]">
              <span>{{ $t('b2b.hero_badge') }}</span>
            </div>

            <h1 class="text-2xl sm:text-4xl lg:text-[44px] font-extrabold tracking-[-0.025em] leading-[1.15] text-white">
              {{ $t('b2b.hero_title_1') }}
              <span class="vl-editorial italic font-semibold text-[#fbe454]">{{ $t('b2b.hero_title_highlight') }}</span>
              {{ $t('b2b.hero_title_2') }}
            </h1>

            <p class="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
              {{ $t('b2b.hero_desc') }}
            </p>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
              <div class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 sm:p-3.5">
                <div class="text-[11px] font-extrabold text-[#fbe454] uppercase tracking-wider">{{ $t('b2b.step1_tag') }}</div>
                <div class="text-xs sm:text-sm font-bold mt-1">{{ $t('b2b.step1_title') }}</div>
                <p class="text-[11px] text-white/75 mt-0.5">{{ $t('b2b.step1_desc') }}</p>
              </div>
              <div class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 sm:p-3.5">
                <div class="text-[11px] font-extrabold text-[#fbe454] uppercase tracking-wider">{{ $t('b2b.step2_tag') }}</div>
                <div class="text-xs sm:text-sm font-bold mt-1">{{ $t('b2b.step2_title') }}</div>
                <p class="text-[11px] text-white/75 mt-0.5">{{ $t('b2b.step2_desc') }}</p>
              </div>
              <div class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 sm:p-3.5">
                <div class="text-[11px] font-extrabold text-[#fbe454] uppercase tracking-wider">{{ $t('b2b.step3_tag') }}</div>
                <div class="text-xs sm:text-sm font-bold mt-1">{{ $t('b2b.step3_title') }}</div>
                <p class="text-[11px] text-white/75 mt-0.5">{{ $t('b2b.step3_desc') }}</p>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 pt-1">
              <a
                href="#packages"
                class="w-full sm:w-auto text-center px-5 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] font-extrabold text-sm transition active:scale-95 shadow-sm">
                {{ $t('b2b.cta_view_packages') }}
              </a>
              <a
                href="#brief-form"
                class="w-full sm:w-auto text-center px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-sm transition active:scale-95">
                {{ $t('b2b.cta_consult') }}
              </a>
            </div>
          </div>

          <div class="lg:col-span-5 space-y-4">
            <div class="overflow-hidden rounded-2xl sm:rounded-3xl border border-white/20 shadow-2xl bg-[#1c2b12]">
              <img
                src="/about-banner.jpg"
                alt="VINALENS"
                class="w-full h-auto aspect-[16/9] object-cover block" />
            </div>
            <div class="grid grid-cols-3 gap-2.5 text-center">
              <div class="rounded-2xl bg-black/25 border border-white/10 px-3 py-2.5">
                <div class="text-lg sm:text-xl font-black text-[#fbe454]">{{ $t('b2b.stat1_val') }}</div>
                <div class="text-[11px] text-white/80">{{ $t('b2b.stat1_label') }}</div>
              </div>
              <div class="rounded-2xl bg-black/25 border border-white/10 px-3 py-2.5">
                <div class="text-lg sm:text-xl font-black text-[#fbe454]">{{ $t('b2b.stat2_val') }}</div>
                <div class="text-[11px] text-white/80">{{ $t('b2b.stat2_label') }}</div>
              </div>
              <div class="rounded-2xl bg-black/25 border border-white/10 px-3 py-2.5">
                <div class="text-lg sm:text-xl font-black text-[#fbe454]">{{ $t('b2b.stat3_val') }}</div>
                <div class="text-[11px] text-white/80">{{ $t('b2b.stat3_label') }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="packages" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div class="space-y-2 max-w-2xl">
          <span class="text-xs font-extrabold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">
            {{ $t('b2b.pkg_eyebrow') }}
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            {{ $t('b2b.pkg_heading') }}
          </h2>
          <p class="text-sm text-neutral-600 dark:text-neutral-400">
            {{ $t('b2b.pkg_desc') }}
          </p>
        </div>
        <div class="text-xs font-semibold text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/10 rounded-2xl px-4 py-2.5">
          {{ $t('b2b.pkg_commitment') }}
        </div>
      </div>

      <input ref="pkgFileInputRef" type="file" accept="image/*" class="hidden" @change="onPkgFilePicked" />
      <input ref="demoBannerInputRef" type="file" accept="image/*" class="hidden" @change="onDemoBannerPicked" />

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <article
          v-for="pkg in packages"
          :key="pkg.code"
          @click="openPackageDetail(pkg.slug)"
          :class="[
            'group cursor-pointer flex flex-col justify-between rounded-[28px] overflow-hidden border transition-all duration-300 vl-card-lift bg-white dark:bg-[#181818]',
            pkg.featured
              ? 'border-[#54713d] dark:border-[#fbe454] ring-2 ring-[#54713d]/20 dark:ring-[#fbe454]/30 shadow-lg'
              : 'border-black/[0.08] dark:border-white/[0.08] shadow-sm hover:shadow-md',
          ]">
          <div>
            <div class="relative aspect-[16/10] overflow-hidden bg-[#233318]">
              <img
                :src="getPackageImage(pkg.slug, pkg.image)"
                :alt="`${pkg.code} ${pkg.name}`"
                loading="lazy"
                class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              <div class="absolute inset-0 bg-gradient-to-t from-[#1b2812]/90 via-transparent to-black/25"></div>

              <div class="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span class="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454] border border-white/15">
                  {{ pkg.code }} / {{ pkg.tier }}
                </span>
                <div class="flex items-center gap-1.5">
                  <button
                    v-if="isAdmin"
                    type="button"
                    :disabled="uploadingSlug === pkg.slug"
                    @click.stop.prevent="triggerChangePkgImage(pkg.slug)"
                    class="px-2.5 py-1 rounded-full bg-black/75 hover:bg-[#fbe454] text-white hover:text-[#1c2b12] text-[11px] font-extrabold border border-white/25 backdrop-blur-md transition shadow">
                    {{ uploadingSlug === pkg.slug ? 'Đang tải...' : '📷 Đổi ảnh' }}
                  </button>
                  <span
                    v-if="pkg.featured"
                    class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-[11px] font-extrabold uppercase tracking-wide shadow">
                    {{ $t('b2b.featured_badge') }}
                  </span>
                </div>
              </div>

              <div class="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
                <h3 class="text-xl sm:text-2xl font-extrabold tracking-tight group-hover:text-[#fbe454] transition-colors">{{ pkg.name }}</h3>
                <div class="text-right flex-shrink-0">
                  <div class="text-lg sm:text-xl font-black text-[#fbe454] leading-none">{{ pkg.price }}</div>
                  <div v-if="pkg.priceUnit" class="text-[11px] text-white/80 mt-0.5">{{ pkg.priceUnit }}</div>
                </div>
              </div>
            </div>

            <div class="p-5 sm:p-6 space-y-4">
              <p class="text-sm font-medium text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {{ pkg.tagline }}
              </p>

              <ul class="space-y-2 text-xs sm:text-[13px] text-neutral-700 dark:text-neutral-300">
                <li v-for="(item, idx) in pkg.deliverables" :key="idx" class="flex items-start gap-2">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#54713d] dark:bg-[#fbe454] mt-1.5 flex-shrink-0"></span>
                  <span class="leading-relaxed">{{ item }}</span>
                </li>
              </ul>

              <div v-if="pkg.note" class="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 px-3 py-2 text-[11px] font-medium text-amber-900 dark:text-amber-200">
                {{ pkg.note }}
              </div>
            </div>
          </div>

          <div class="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] space-y-3">
            <div class="text-xs text-neutral-600 dark:text-neutral-400">
              <strong class="text-[#54713d] dark:text-[#8fb573]">{{ $t('b2b.goal_label') }}</strong> {{ pkg.goal }}
            </div>
            <button
              type="button"
              @click.stop="selectPackage(pkg)"
              :class="[
                'w-full h-11 px-4 rounded-full font-bold text-sm transition active:scale-[0.98] flex items-center justify-center gap-1.5 whitespace-nowrap',
                pkg.featured
                  ? 'bg-[#54713d] hover:bg-[#435c30] text-white shadow-sm'
                  : 'bg-[#f2f2ed] hover:bg-[#54713d] hover:text-white dark:bg-neutral-800 dark:hover:bg-[#54713d] text-neutral-900 dark:text-white',
              ]">
              <span>{{ pkg.cta }}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </article>

        <article class="flex flex-col justify-between rounded-[28px] p-6 sm:p-7 bg-gradient-to-br from-[#233318] to-[#54713d] text-white border border-white/15 shadow-md">
          <div class="space-y-4">
            <span class="inline-block px-3 py-1 rounded-full bg-white/15 text-[#fbe454] text-[11px] font-extrabold uppercase tracking-wider">
              {{ $t('b2b.diff_badge') }}
            </span>
            <h3 class="text-2xl font-extrabold leading-tight">
              {{ $t('b2b.diff_title') }}
            </h3>
            <p class="text-sm text-white/85 leading-relaxed">
              {{ $t('b2b.diff_desc') }}
            </p>

            <!-- Nút ảnh Demo sản phẩm SMEs trọng tâm VINALENS NINH BÌNH -->
            <div class="pt-1 space-y-1.5">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">
                Nơi Demo sản phẩm thực tế của SMEs:
              </div>
              <div class="relative group/dbtn rounded-2xl overflow-hidden border border-[#fbe454]/45 hover:border-[#fbe454] shadow-lg bg-[#162111]">
                <NuxtLink :to="localePath('/b2b/showcase')" class="block relative h-32 sm:h-36 w-full">
                  <img
                    :src="demoBannerImage"
                    alt="VINALENS Ninh Bình — Demo Sản Phẩm SMEs"
                    class="w-full h-full object-cover object-[center_43%] transition-transform duration-500 group-hover/dbtn:scale-105 block" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15 pointer-events-none" />
                  <span class="absolute bottom-2 right-2.5 px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-[11px] font-extrabold shadow">
                    Xem sản phẩm SMEs →
                  </span>
                </NuxtLink>
                <button
                  v-if="isAdmin"
                  type="button"
                  :disabled="uploadingDemoBanner"
                  @click.stop.prevent="demoBannerInputRef?.click()"
                  class="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-full bg-black/75 hover:bg-[#fbe454] text-white hover:text-[#1c2b12] text-[10px] font-extrabold border border-white/25 backdrop-blur-md transition">
                  {{ uploadingDemoBanner ? 'Đang tải...' : '📷 Đổi ảnh' }}
                </button>
              </div>
            </div>
          </div>

          <div class="pt-4 space-y-2.5">
            <NuxtLink
              :to="localePath('/lens')"
              class="w-full h-11 rounded-full bg-white text-[#233318] hover:bg-[#fbe454] font-bold text-sm transition flex items-center justify-center gap-1.5">
              <span>{{ $t('b2b.explore_map_cta') }}</span>
              <span aria-hidden="true">→</span>
            </NuxtLink>
          </div>
        </article>
      </div>
    </section>

    <section id="about-us" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20">
      <div class="rounded-[32px] bg-[#293b1c] text-white p-6 sm:p-10 lg:p-12 border border-white/10 shadow-xl space-y-8">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/15">
          <div class="space-y-2 max-w-2xl">
            <span class="inline-block px-3 py-1 rounded-lg bg-white text-[#233318] text-xs font-black uppercase tracking-widest">
              {{ $t('b2b.about_badge') }}
            </span>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-white">
              {{ $t('b2b.about_heading') }}
            </h2>
          </div>
          <div class="flex flex-col items-start lg:items-end gap-2">
            <img src="/logo-full.png" alt="VINALENS" class="h-11 sm:h-12 w-auto object-contain" />
            <span class="text-xs italic text-[#fbe454]">{{ $t('b2b.about_motto') }}</span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div class="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-2">
            <div class="text-xs font-extrabold uppercase tracking-widest text-[#fbe454]">{{ $t('b2b.vision_title') }}</div>
            <p class="text-sm text-white/90 leading-relaxed">
              {{ $t('b2b.vision_desc') }}
            </p>
          </div>
          <div class="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-2">
            <div class="text-xs font-extrabold uppercase tracking-widest text-[#fbe454]">{{ $t('b2b.mission_title') }}</div>
            <p class="text-sm text-white/90 leading-relaxed">
              {{ $t('b2b.mission_desc') }}
            </p>
          </div>
          <div class="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-3">
            <div class="text-xs font-extrabold uppercase tracking-widest text-[#fbe454]">{{ $t('b2b.values_title') }}</div>
            <div class="flex flex-wrap gap-2">
              <span class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-extrabold">{{ $t('b2b.val_creativity') }}</span>
              <span class="px-3 py-1 rounded-full bg-[#e69f28] text-white text-xs font-extrabold">{{ $t('b2b.val_connection') }}</span>
              <span class="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold">{{ $t('b2b.val_authenticity') }}</span>
              <span class="px-3 py-1 rounded-full bg-black/35 text-white text-xs font-bold border border-white/15">{{ $t('b2b.val_culture') }}</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div class="rounded-2xl bg-black/25 border border-white/10 p-5">
            <div class="text-base font-black text-[#fbe454] mb-1">{{ $t('b2b.vina_title') }}</div>
            <p class="text-xs sm:text-sm text-white/80 leading-relaxed">
              {{ $t('b2b.vina_desc') }}
            </p>
          </div>
          <div class="rounded-2xl bg-black/25 border border-white/10 p-5">
            <div class="text-base font-black text-[#fbe454] mb-1">{{ $t('b2b.lens_title') }}</div>
            <p class="text-xs sm:text-sm text-white/80 leading-relaxed">
              {{ $t('b2b.lens_desc') }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <section id="journey" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5 space-y-5">
          <span class="text-xs font-extrabold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">
            {{ $t('b2b.loop_eyebrow') }}
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white leading-tight">
            {{ $t('b2b.loop_heading') }}
          </h2>
          <div class="space-y-3.5">
            <div class="rounded-2xl bg-white dark:bg-[#181818] border border-black/[0.07] dark:border-white/10 p-4">
              <div class="font-bold text-sm text-[#54713d] dark:text-[#8fb573]">{{ $t('b2b.loop1_title') }}</div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                {{ $t('b2b.loop1_desc') }}
              </p>
            </div>
            <div class="rounded-2xl bg-white dark:bg-[#181818] border border-black/[0.07] dark:border-white/10 p-4">
              <div class="font-bold text-sm text-[#54713d] dark:text-[#8fb573]">{{ $t('b2b.loop2_title') }}</div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                {{ $t('b2b.loop2_desc') }}
              </p>
            </div>
            <div class="rounded-2xl bg-white dark:bg-[#181818] border border-black/[0.07] dark:border-white/10 p-4">
              <div class="font-bold text-sm text-[#54713d] dark:text-[#8fb573]">{{ $t('b2b.loop3_title') }}</div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                {{ $t('b2b.loop3_desc') }}
              </p>
            </div>
          </div>
        </div>

        <div id="brief-form" class="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 shadow-sm">
          <div class="mb-5">
            <span class="text-xs font-extrabold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">{{ $t('b2b.form_eyebrow') }}</span>
            <h3 class="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white mt-1">{{ $t('b2b.form_heading') }}</h3>
            <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              {{ $t('b2b.form_desc') }}
            </p>
          </div>

          <form @submit.prevent="submitBrief" class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">{{ $t('b2b.form_pkg_label') }}</label>
              <select
                v-model="briefForm.selectedPackage"
                class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#54713d]">
                <option v-for="pkg in packages" :key="pkg.code" :value="`${pkg.code} / ${pkg.tier} — ${pkg.name} (${pkg.price})`">
                  {{ pkg.code }} / {{ pkg.tier }} — {{ pkg.name }} ({{ pkg.price }})
                </option>
              </select>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">{{ $t('b2b.form_biz_label') }}</label>
                <input
                  v-model="briefForm.businessName"
                  type="text"
                  required
                  :placeholder="$t('b2b.form_biz_ph')"
                  class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]" />
              </div>
              <div>
                <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">{{ $t('b2b.form_prov_label') }}</label>
                <select
                  v-model="briefForm.province"
                  class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]">
                  <option v-for="prov in allProvinces" :key="prov" :value="prov">{{ prov }}</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">{{ $t('b2b.form_contact_label') }}</label>
              <input
                v-model="briefForm.contact"
                type="text"
                required
                :placeholder="$t('b2b.form_contact_ph')"
                class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]" />
            </div>

            <div>
              <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">{{ $t('b2b.form_goal_label') }}</label>
              <textarea
                v-model="briefForm.goal"
                rows="3"
                :placeholder="$t('b2b.form_goal_ph')"
                class="w-full p-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]"></textarea>
            </div>

            <button
              type="submit"
              class="w-full h-12 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white font-extrabold text-sm transition active:scale-[0.99] shadow-sm">
              {{ $t('b2b.form_submit') }}
            </button>
          </form>

          <div v-if="submittedBrief" class="mt-5 rounded-2xl bg-[#54713d]/10 dark:bg-[#54713d]/25 border border-[#54713d]/30 p-4 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-[#54713d] dark:text-[#fbe454]">
                {{ $t('b2b.form_ready') }}
              </span>
              <button
                type="button"
                @click="copyBrief"
                class="px-3 py-1 rounded-full bg-[#54713d] text-white text-[11px] font-bold hover:bg-[#435c30] transition">
                {{ copiedToast ? $t('b2b.copied_brief') : $t('b2b.copy_brief') }}
              </button>
            </div>
            <pre class="whitespace-pre-wrap text-xs text-neutral-700 dark:text-neutral-200 font-sans leading-relaxed">{{ submittedBrief }}</pre>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
