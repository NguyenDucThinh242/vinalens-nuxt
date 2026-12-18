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
    <div class="border-b border-[#181916]/12 dark:border-white/12 bg-[#fbfaf7]/92 dark:bg-[#10120f]/92 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div class="flex flex-wrap items-center gap-5 font-bold uppercase tracking-wider">
          <a href="#packages" class="text-[#4e6b38] dark:text-[#fbe454] border-b-2 border-current pb-0.5">
            {{ $t('b2b.nav_packages') }}
          </a>
          <a href="#about-us" class="text-[#5e6057] dark:text-neutral-300 hover:text-[#181916] dark:hover:text-white transition-colors">
            {{ $t('b2b.nav_about') }}
          </a>
          <a href="#journey" class="text-[#5e6057] dark:text-neutral-300 hover:text-[#181916] dark:hover:text-white transition-colors">
            {{ $t('b2b.nav_journey') }}
          </a>
          <NuxtLink :to="localePath('/b2b/showcase')" class="text-[#5e6057] dark:text-neutral-300 hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            SHOWREELS SMEs ↗
          </NuxtLink>
        </div>
        <div class="flex items-center gap-5">
          <NuxtLink
            :to="localePath('/')"
            class="text-xs font-semibold text-[#5e6057] dark:text-neutral-400 hover:text-[#181916] dark:hover:text-white transition-colors">
            {{ $t('b2b.back_to_feed') }}
          </NuxtLink>
          <a
            href="#brief-form"
            class="text-xs font-extrabold uppercase tracking-wider text-[#4e6b38] dark:text-[#fbe454] hover:text-[#181916] dark:hover:text-white transition-colors">
            {{ $t('b2b.send_request_now') }} ↗
          </a>
        </div>
      </div>
    </div>

    <!-- Hero Split kiểu 5bitagency: 0px sharp frames, chữ đối lập đậm/mảnh + đường kẻ 1px, không nhồi hộp bo góc tròn -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
      <div class="bg-[#0f140d] text-white grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div class="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-6 vl-hero-enter">
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold uppercase tracking-widest text-[#fbe454]">{{ $t('b2b.hero_badge') }}</span>
              <span class="h-[1px] w-14 bg-[#fbe454]/60" />
            </div>

            <h1 class="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.02em] leading-[1.15] uppercase text-white">
              {{ $t('b2b.hero_title_1') }}
              <span class="text-[#fbe454]">{{ $t('b2b.hero_title_highlight') }}</span>
              <span class="font-normal text-white/90"> {{ $t('b2b.hero_title_2') }}</span>
            </h1>

            <p class="text-sm sm:text-base text-[#cfcfcf] leading-relaxed max-w-2xl">
              {{ $t('b2b.hero_desc') }}
            </p>
          </div>

          <div class="grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
            <div>
              <div class="text-[11px] font-bold text-[#fbe454] uppercase tracking-wider">{{ $t('b2b.step1_tag') }}</div>
              <div class="text-xs sm:text-sm font-semibold mt-1">{{ $t('b2b.step1_title') }}</div>
            </div>
            <div class="border-l border-white/12 pl-4">
              <div class="text-[11px] font-bold text-[#fbe454] uppercase tracking-wider">{{ $t('b2b.step2_tag') }}</div>
              <div class="text-xs sm:text-sm font-semibold mt-1">{{ $t('b2b.step2_title') }}</div>
            </div>
            <div class="border-l border-white/12 pl-4">
              <div class="text-[11px] font-bold text-[#fbe454] uppercase tracking-wider">{{ $t('b2b.step3_tag') }}</div>
              <div class="text-xs sm:text-sm font-semibold mt-1">{{ $t('b2b.step3_title') }}</div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-8 pt-2">
            <a
              href="#packages"
              class="text-sm sm:text-base font-extrabold uppercase tracking-wider text-[#fbe454] hover:text-white transition-colors inline-flex items-center gap-1.5">
              <span>{{ $t('b2b.cta_view_packages') }}</span>
              <span>↗</span>
            </a>
            <NuxtLink
              :to="localePath('/b2b/showcase')"
              class="text-sm sm:text-base font-medium text-white/80 hover:text-white border-b border-white/50 hover:border-white pb-1 transition-colors">
              Khám phá Portfolio SMEs
            </NuxtLink>
          </div>
        </div>

        <div class="lg:col-span-5 relative min-h-[280px] bg-[#161e13] flex flex-col justify-between">
          <div class="relative flex-1 overflow-hidden">
            <img
              src="/about-banner.jpg"
              alt="VINALENS"
              class="w-full h-full object-cover block" />
          </div>
          <div class="grid grid-cols-3 border-t border-white/15 bg-[#0b0f0a] text-center divide-x divide-white/12">
            <div class="px-3 py-3.5">
              <div class="text-lg sm:text-xl font-bold text-[#fbe454]">{{ $t('b2b.stat1_val') }}</div>
              <div class="text-[11px] uppercase tracking-wider text-white/70 mt-0.5">{{ $t('b2b.stat1_label') }}</div>
            </div>
            <div class="px-3 py-3.5">
              <div class="text-lg sm:text-xl font-bold text-[#fbe454]">{{ $t('b2b.stat2_val') }}</div>
              <div class="text-[11px] uppercase tracking-wider text-white/70 mt-0.5">{{ $t('b2b.stat2_label') }}</div>
            </div>
            <div class="px-3 py-3.5">
              <div class="text-lg sm:text-xl font-bold text-[#fbe454]">{{ $t('b2b.stat3_val') }}</div>
              <div class="text-[11px] uppercase tracking-wider text-white/70 mt-0.5">{{ $t('b2b.stat3_label') }}</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="packages" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20">
      <!-- Section Header inline với đường kẻ 1px kiểu 5bitagency -->
      <div class="space-y-3 mb-10">
        <div class="flex items-center gap-4">
          <h2 class="text-lg sm:text-2xl font-bold uppercase tracking-wide whitespace-nowrap">
            <span class="text-[#4e6b38] dark:text-[#fbe454]">DỊCH VỤ</span>
            <span class="text-[#181916] dark:text-white ml-1.5">&amp; 5 GÓI GIẢI PHÁP</span>
          </h2>
          <div class="h-[1px] flex-1 bg-[#4e6b38] dark:bg-[#fbe454]/60" />
        </div>
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs sm:text-sm text-[#5e6057] dark:text-[#a3a69c]">
          <p>{{ $t('b2b.pkg_desc') }}</p>
          <span class="font-semibold uppercase tracking-wider text-[#181916] dark:text-neutral-300">{{ $t('b2b.pkg_commitment') }}</span>
        </div>
      </div>

      <input ref="pkgFileInputRef" type="file" accept="image/*" class="hidden" @change="onPkgFilePicked" />
      <input ref="demoBannerInputRef" type="file" accept="image/*" class="hidden" @change="onDemoBannerPicked" />

      <!-- Lưới 5 Gói: Khung ảnh 0px góc vuông không chữ đè lên ảnh, bố cục tách bạch chuẩn Agency -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <article
          v-for="pkg in packages"
          :key="pkg.code"
          @click="openPackageDetail(pkg.slug)"
          :class="[
            'group cursor-pointer flex flex-col justify-between rounded-none bg-white dark:bg-[#151814] border transition-colors duration-200',
            pkg.featured
              ? 'border-[#4e6b38] dark:border-[#fbe454]'
              : 'border-[#181916]/12 dark:border-white/12 hover:border-[#4e6b38] dark:hover:border-[#fbe454]/70',
          ]">
          <div>
            <!-- Khung ảnh 16:10 nguyên bản, góc vuông 0px, không phủ màn đen hay chữ to đè lên ảnh -->
            <div class="relative aspect-[16/10] overflow-hidden bg-[#161e13]">
              <img
                :src="getPackageImage(pkg.slug, pkg.image)"
                :alt="`${pkg.code} ${pkg.name}`"
                loading="lazy"
                class="w-full h-full object-cover vl-photo-zoom block" />

              <span
                v-if="pkg.featured"
                class="absolute top-0 left-0 px-3 py-1 bg-[#fbe454] text-[#181916] text-[10px] font-extrabold uppercase tracking-widest">
                {{ $t('b2b.featured_badge') }}
              </span>

              <button
                v-if="isAdmin"
                type="button"
                :disabled="uploadingSlug === pkg.slug"
                @click.stop.prevent="triggerChangePkgImage(pkg.slug)"
                class="absolute top-2.5 right-2.5 px-2.5 py-1 bg-black/80 hover:bg-[#fbe454] text-white hover:text-[#181916] text-[11px] font-bold uppercase tracking-wider transition">
                {{ uploadingSlug === pkg.slug ? 'Đang tải...' : '📷 Đổi ảnh' }}
              </button>
            </div>

            <!-- Khối nội dung đặt hoàn toàn ngoài ảnh kèm đường kẻ 1px đặc trưng -->
            <div class="p-5 sm:p-6 space-y-4">
              <div>
                <div class="flex items-baseline justify-between gap-2 text-[11px] font-bold uppercase tracking-widest text-[#4e6b38] dark:text-[#fbe454]">
                  <span>{{ pkg.code }} / {{ pkg.tier }}</span>
                  <span class="text-base sm:text-lg font-extrabold text-[#181916] dark:text-[#fbe454]">
                    {{ pkg.price }}<small v-if="pkg.priceUnit" class="text-[11px] font-normal text-[#6e7066] dark:text-neutral-400 ml-0.5">{{ pkg.priceUnit }}</small>
                  </span>
                </div>
                <h3 class="text-xl font-bold uppercase tracking-tight text-[#181916] dark:text-white group-hover:text-[#4e6b38] dark:group-hover:text-[#fbe454] transition-colors mt-1.5">
                  {{ pkg.name }}
                </h3>
                <div class="h-[1px] w-full bg-[#4e6b38]/35 dark:bg-[#fbe454]/35 mt-3.5" />
              </div>

              <p class="text-[13.5px] text-[#3a3c36] dark:text-[#cfcfcf] leading-relaxed">
                {{ pkg.tagline }}
              </p>

              <ul class="space-y-2 text-xs sm:text-[13px] text-[#4a4c45] dark:text-neutral-300">
                <li v-for="(item, idx) in pkg.deliverables" :key="idx" class="flex items-start gap-2.5">
                  <span class="text-[#4e6b38] dark:text-[#fbe454] font-bold leading-snug">—</span>
                  <span class="leading-relaxed">{{ item }}</span>
                </li>
              </ul>

              <div v-if="pkg.note" class="border-l-2 border-amber-500 pl-3 py-1 text-[11.5px] text-[#5e6057] dark:text-neutral-400">
                {{ pkg.note }}
              </div>
            </div>
          </div>

          <div class="px-5 sm:px-6 pb-5 pt-3.5 border-t border-[#181916]/10 dark:border-white/10 space-y-3">
            <div class="text-xs text-[#5e6057] dark:text-neutral-400">
              <strong class="uppercase tracking-wider text-[#181916] dark:text-neutral-200">{{ $t('b2b.goal_label') }}</strong> {{ pkg.goal }}
            </div>
            <div class="flex items-center justify-between pt-1">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-[#6e7066] dark:text-neutral-400 group-hover:text-[#181916] dark:group-hover:text-white transition-colors">
                Chi tiết &amp; Demo
              </span>
              <button
                type="button"
                @click.stop="selectPackage(pkg)"
                class="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-extrabold uppercase tracking-wider text-[#4e6b38] dark:text-[#fbe454] hover:text-[#181916] dark:hover:text-white transition-colors">
                <span>{{ pkg.cta }}</span>
                <span>↗</span>
              </button>
            </div>
          </div>
        </article>

        <!-- Ô thứ 6: SHOWREELS & DEMO SẢN PHẨM SMES góc vuông 0px -->
        <article class="flex flex-col justify-between rounded-none p-6 sm:p-7 bg-[#0f140d] text-white border border-white/12">
          <div class="space-y-4">
            <div class="text-[11px] font-bold uppercase tracking-widest text-[#fbe454]">
              {{ $t('b2b.diff_badge') }}
            </div>
            <h3 class="text-xl sm:text-2xl font-bold uppercase leading-snug">
              {{ $t('b2b.diff_title') }}
            </h3>
            <div class="h-[1px] w-full bg-[#fbe454]/45" />
            <p class="text-[13.5px] text-[#cfcfcf] leading-relaxed">
              {{ $t('b2b.diff_desc') }}
            </p>

            <div class="pt-1 space-y-2">
              <div class="text-[11px] font-bold uppercase tracking-widest text-[#fbe454]">
                PORTFOLIO · DEMO SẢN PHẨM SMES:
              </div>
              <div class="relative group/dbtn rounded-none overflow-hidden border border-white/20 hover:border-[#fbe454] bg-[#162111]">
                <NuxtLink :to="localePath('/b2b/showcase')" class="block relative h-36 sm:h-40 w-full">
                  <img
                    :src="demoBannerImage"
                    alt="VINALENS Ninh Bình — Demo Sản Phẩm SMEs"
                    class="w-full h-full object-cover object-[center_43%] vl-photo-zoom block" />
                  <span class="absolute bottom-0 right-0 px-3 py-1.5 bg-[#0f140d]/90 text-[#fbe454] text-[11px] font-extrabold uppercase tracking-wider">
                    MỞ PORTFOLIO SMEs ↗
                  </span>
                </NuxtLink>
                <button
                  v-if="isAdmin"
                  type="button"
                  :disabled="uploadingDemoBanner"
                  @click.stop.prevent="demoBannerInputRef?.click()"
                  class="absolute top-2 right-2 z-10 px-2.5 py-1 bg-black/80 hover:bg-[#fbe454] text-white hover:text-[#181916] text-[10px] font-bold uppercase tracking-wider transition">
                  {{ uploadingDemoBanner ? 'Đang tải...' : '📷 Đổi ảnh' }}
                </button>
              </div>
            </div>
          </div>

          <div class="pt-5 border-t border-white/15">
            <NuxtLink
              :to="localePath('/lens')"
              class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#fbe454] hover:text-white transition-colors">
              <span>{{ $t('b2b.explore_map_cta') }}</span>
              <span>↗</span>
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

        <!-- Form tư vấn kiểu 5bitagency: Input nền trong suốt chỉ có đường kẻ đáy 1px (border-b), CTA chữ + mũi tên chéo ↗ -->
        <div id="brief-form" class="lg:col-span-7 bg-white dark:bg-[#151814] border border-[#181916]/12 dark:border-white/12 p-6 sm:p-9">
          <div class="mb-7">
            <div class="flex items-center gap-3 mb-2">
              <span class="text-xs font-bold uppercase tracking-widest text-[#4e6b38] dark:text-[#fbe454]">{{ $t('b2b.form_eyebrow') }}</span>
              <span class="h-[1px] flex-1 bg-[#4e6b38]/35 dark:bg-[#fbe454]/35" />
            </div>
            <h3 class="text-xl sm:text-2xl font-bold uppercase text-[#181916] dark:text-white">{{ $t('b2b.form_heading') }}</h3>
            <p class="text-xs sm:text-sm text-[#5e6057] dark:text-neutral-400 mt-1">
              {{ $t('b2b.form_desc') }}
            </p>
          </div>

          <form @submit.prevent="submitBrief" class="space-y-6">
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#5e6057] dark:text-neutral-400 mb-1.5">{{ $t('b2b.form_pkg_label') }}</label>
              <select
                v-model="briefForm.selectedPackage"
                class="w-full h-11 bg-transparent border-b border-[#181916]/25 dark:border-white/25 focus:border-[#4e6b38] dark:focus:border-[#fbe454] text-sm font-semibold outline-none">
                <option v-for="pkg in packages" :key="pkg.code" :value="`${pkg.code} / ${pkg.tier} — ${pkg.name} (${pkg.price})`" class="bg-white dark:bg-neutral-900">
                  {{ pkg.code }} / {{ pkg.tier }} — {{ pkg.name }} ({{ pkg.price }})
                </option>
              </select>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[#5e6057] dark:text-neutral-400 mb-1.5">{{ $t('b2b.form_biz_label') }}</label>
                <input
                  v-model="briefForm.businessName"
                  type="text"
                  required
                  :placeholder="$t('b2b.form_biz_ph')"
                  class="w-full h-11 bg-transparent border-b border-[#181916]/25 dark:border-white/25 focus:border-[#4e6b38] dark:focus:border-[#fbe454] text-sm outline-none" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[#5e6057] dark:text-neutral-400 mb-1.5">{{ $t('b2b.form_prov_label') }}</label>
                <select
                  v-model="briefForm.province"
                  class="w-full h-11 bg-transparent border-b border-[#181916]/25 dark:border-white/25 focus:border-[#4e6b38] dark:focus:border-[#fbe454] text-sm outline-none">
                  <option v-for="prov in allProvinces" :key="prov" :value="prov" class="bg-white dark:bg-neutral-900">{{ prov }}</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#5e6057] dark:text-neutral-400 mb-1.5">{{ $t('b2b.form_contact_label') }}</label>
              <input
                v-model="briefForm.contact"
                type="text"
                required
                :placeholder="$t('b2b.form_contact_ph')"
                class="w-full h-11 bg-transparent border-b border-[#181916]/25 dark:border-white/25 focus:border-[#4e6b38] dark:focus:border-[#fbe454] text-sm outline-none" />
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#5e6057] dark:text-neutral-400 mb-1.5">{{ $t('b2b.form_goal_label') }}</label>
              <textarea
                v-model="briefForm.goal"
                rows="2"
                :placeholder="$t('b2b.form_goal_ph')"
                class="w-full py-2.5 bg-transparent border-b border-[#181916]/25 dark:border-white/25 focus:border-[#4e6b38] dark:focus:border-[#fbe454] text-sm outline-none"></textarea>
            </div>

            <div class="pt-2 flex justify-end">
              <button
                type="submit"
                class="inline-flex items-center gap-2 text-sm sm:text-base font-extrabold uppercase tracking-wider text-[#4e6b38] dark:text-[#fbe454] hover:text-[#181916] dark:hover:text-white border-b-2 border-current pb-1 transition-colors cursor-pointer">
                <span>{{ $t('b2b.form_submit') }}</span>
                <span>↗</span>
              </button>
            </div>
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
