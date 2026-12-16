<script setup lang="ts">
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';

const localePath = useLocalePath();

useHead({
  title: 'Hợp tác B2B & Giới thiệu VINALENS — Local Stories, Through A Brand Lens',
  meta: [
    {
      name: 'description',
      content:
        'Cửa hàng giải pháp truyền thông thương hiệu B2B gắn với văn hoá 34 tỉnh Việt Nam: từ gói Local Explore 0đ, Local Starter 4,9 triệu, Local Story 9,9 triệu đến dự án Local Signature và vận hành Local Growth.',
    },
  ],
});

interface B2BPackage {
  code: string;
  tier: string;
  name: string;
  price: string;
  priceUnit?: string;
  featured?: boolean;
  tagline: string;
  goal: string;
  note?: string;
  image: string;
  cta: string;
  deliverables: string[];
}

const packages: B2BPackage[] = [
  {
    code: '01',
    tier: 'FREE ENTRY',
    name: 'Local Explore',
    price: '0đ',
    tagline: 'Mở hồ sơ nhận diện & Đánh giá tiềm năng câu chuyện bản địa cho doanh nghiệp địa phương.',
    goal: 'Thu hút SME, homestay, quán bản địa & làng nghề gia nhập hệ sinh thái VINALENS.',
    image: '/images/packages/01-local-explore.jpg',
    cta: 'Đăng ký hồ sơ 0đ',
    deliverables: [
      'Khởi tạo Business Profile chuẩn nhận diện trên hệ thống VINALENS',
      'Đánh giá câu chuyện thương hiệu sơ bộ dưới lăng kính văn hoá vùng miền',
      'Đề xuất hướng khai thác nội dung phù hợp với sản phẩm & điểm đến',
      'Cơ hội xuất hiện trước tệp khán giả B2C trên nền tảng (khi đạt tiêu chí tuyển chọn)',
    ],
  },
  {
    code: '02',
    tier: 'ENTRY PRODUCT',
    name: 'Local Starter',
    price: '4,9 triệu',
    priceUnit: '/ gói sản xuất',
    tagline: 'Sản xuất thử nghiệm gọn nhẹ, có ngay bộ tư liệu hình ảnh & video chuẩn điện ảnh để kiểm chứng phản hồi B2C.',
    goal: 'Chuyển đổi khách hàng B2B lần đầu với chi phí dễ quyết định.',
    image: '/images/packages/02-local-starter.jpg',
    cta: 'Chọn Local Starter',
    deliverables: [
      'Local Story Audit cơ bản — rà soát điểm chạm văn hoá & góc kể thu hút du khách',
      '01 Video thương hiệu (45–60 giây) truyền tải bối cảnh và con người bản địa',
      '02 Short Clips dọc tối ưu cho Reels / TikTok / YouTube Shorts',
      '10 Hình ảnh biên tập độ phân giải cao dùng cho web, social & booking',
      '05 Ý tưởng khai thác tiếp theo + 01 Story Page chính thức trên VINALENS',
    ],
  },
  {
    code: '03',
    tier: 'CORE PRODUCT',
    name: 'Local Story',
    price: '9,9 triệu',
    priceUnit: '/ trọn gói chiến dịch',
    featured: true,
    tagline: 'Hệ thống kể chuyện toàn diện từ chiến lược trục nội dung, phim flagship đến phân phối & báo cáo chuyển đổi B2C.',
    goal: 'Gói chủ lực tối ưu độ phủ thương hiệu, lưu ghim và chuyển đổi khách thật.',
    image: '/images/packages/03-local-story.jpg',
    cta: 'Đặt lịch Local Story',
    deliverables: [
      'Local Value Audit & Story Map — định hình bản sắc độc bản theo bản đồ 34 tỉnh',
      'Xây dựng 03–04 Content Pillars (trụ cột nội dung) xuyên suốt cho thương hiệu',
      '01 Flagship Video (2–3 phút) kể sâu giá trị con người, nghề & vùng đất',
      '04 Short Clips + 20 Hình ảnh biên tập đa định dạng cho mọi điểm chạm',
      '01 Bài Storytelling chuyên sâu + Content Roadmap 30 ngày + Báo cáo phân phối B2C',
    ],
  },
  {
    code: '04',
    tier: 'CUSTOM PROJECT',
    name: 'Local Signature',
    price: 'Từ 19,9 triệu',
    priceUnit: '/ dự án may đo',
    tagline: 'Nghiên cứu văn hoá chuyên sâu tại thực địa, sản xuất phim tài liệu chủ lực và chiến dịch đa nền tảng theo brief.',
    goal: 'Dành cho Resort, DMC/Tour lớn, Nhãn hàng & Làng nghề muốn tạo dấu ấn đẳng cấp.',
    image: '/images/packages/04-local-signature.jpg',
    cta: 'Gửi Brief dự án lớn',
    deliverables: [
      'Nghiên cứu văn hoá & bối cảnh bản địa chuyên sâu trực tiếp tại địa phương',
      'Xây dựng Local Story Bank — ngân hàng câu chuyện & tư liệu dùng trọn năm',
      'Flagship Documentary (phim tài liệu thương hiệu) & hệ nội dung đa định dạng',
      'Content Strategy 90 ngày + thiết kế Business Landing Page chuyển đổi riêng',
      'Chiến dịch truyền thông tổng lực theo brief gắn KPI thương hiệu/booking',
    ],
  },
  {
    code: '05',
    tier: 'RECURRING SERVICE',
    name: 'Local Growth',
    price: '1,9 – 2,9 triệu',
    priceUnit: '/ tháng',
    tagline: 'Tái khai thác kho tư liệu đã sản xuất thành nội dung mới đều đặn hàng tháng theo mùa lễ hội 6 vùng.',
    goal: 'Duy trì hiện diện liên tục & tối ưu ROI dài hạn mà không tốn chi phí quay mới.',
    note: 'Áp dụng cho khách hàng đã hoàn thành dự án Production. Không bao gồm chi phí quay mới.',
    image: '/images/packages/05-local-growth.jpg',
    cta: 'Đăng ký Local Growth',
    deliverables: [
      'Tái khai thác & dựng mới 02–04 Short Clips/tháng từ kho tư liệu gốc đã quay',
      'Cập nhật Content Roadmap hàng tháng khớp lịch lễ hội & mùa du lịch 34 tỉnh',
      'Gợi ý kịch bản triển khai nội dung cho đội ngũ vận hành tại doanh nghiệp',
      'Cập nhật Business Profile trên VINALENS & báo cáo hiệu quả định kỳ hàng tháng',
    ],
  },
];

const allProvinces = VIETNAM_REGIONS.flatMap((r) => r.provinces.map((p) => p.name)).sort((a, b) => a.localeCompare(b, 'vi'));

const briefForm = reactive({
  selectedPackage: '03 / CORE PRODUCT — Local Story (9,9 triệu)',
  businessName: '',
  province: 'Đà Nẵng',
  contact: '',
  goal: '',
});

const submittedBrief = ref<string | null>(null);
const copiedToast = ref(false);

function selectPackage(pkg: B2BPackage) {
  briefForm.selectedPackage = `${pkg.code} / ${pkg.tier} — ${pkg.name} (${pkg.price})`;
  if (import.meta.client) {
    document.getElementById('brief-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function submitBrief() {
  const summary = [
    `[VINALENS B2B BRIEF]`,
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
  } catch {
    // clipboard fallback silently ignored
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#faf9f5] dark:bg-[#111111] text-[#181815] dark:text-neutral-100 pb-16">
    <!-- Sub-anchor bar đẩy rõ Bán hàng B2B + About Us ngay đầu trang -->
    <div class="border-b border-black/[0.06] dark:border-white/[0.08] bg-white/85 dark:bg-[#151515]/90 backdrop-blur-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 font-bold">
          <a href="#packages" class="px-3.5 py-1.5 rounded-full bg-[#54713d] text-white transition hover:bg-[#435c30]">
            5 Gói Dịch Vụ B2B
          </a>
          <a href="#about-us" class="px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition">
            About Us · Bản sắc VINALENS
          </a>
          <a href="#journey" class="px-3.5 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition">
            Cách kết nối B2C → B2B
          </a>
        </div>
        <div class="flex items-center gap-2">
          <NuxtLink
            :to="localePath('/')"
            class="px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-[#54713d] dark:hover:text-[#fbe454] transition">
            ← Xem Feed Khám phá B2C
          </NuxtLink>
          <a
            href="#brief-form"
            class="px-3.5 py-1.5 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] text-xs font-extrabold transition active:scale-95">
            Gửi Brief ngay
          </a>
        </div>
      </div>
    </div>

    <!-- HERO CONCEPT ART: Forest #54713d -> #233318 + Gold #fbe454 -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
      <div class="relative overflow-hidden rounded-[28px] sm:rounded-[36px] bg-gradient-to-br from-[#233318] via-[#3d552b] to-[#54713d] text-white shadow-xl border border-white/10">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-10 lg:p-12 items-center">
          <div class="lg:col-span-7 space-y-5 vl-hero-enter">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-[#fbe454]">
              <span>VINALENS Studio for Brands</span>
              <span aria-hidden="true">·</span>
              <span>B2B Agency Model</span>
            </div>

            <h1 class="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.12] text-white">
              Biến câu chuyện bản địa thành
              <span class="text-[#fbe454]">tài sản thương hiệu</span>
              thu hút khách thật.
            </h1>

            <p class="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl">
              VINALENS đồng hành cùng Resort, Tour/DMC, Làng nghề, Đặc sản và Nhãn hàng khai thác chất liệu văn hoá 6 vùng – 34 tỉnh: từ đánh giá miễn phí, sản xuất phim/ảnh chuẩn điện ảnh đến phân phối trực tiếp trước tệp người xem B2C và báo cáo chuyển đổi rõ ràng.
            </p>

            <!-- 3 bước Discover -> Create -> Distribute giống Concept Art của bạn -->
            <div class="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1">
              <div class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 sm:p-3.5">
                <div class="text-[11px] font-extrabold text-[#fbe454] uppercase tracking-wider">01 · Discover</div>
                <div class="text-xs sm:text-sm font-bold mt-1">Nghiên cứu bản sắc</div>
                <p class="text-[11px] text-white/75 mt-0.5 hidden sm:block">Tìm chất liệu địa phương khác biệt trên 34 tỉnh.</p>
              </div>
              <div class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 sm:p-3.5">
                <div class="text-[11px] font-extrabold text-[#fbe454] uppercase tracking-wider">02 · Create</div>
                <div class="text-xs sm:text-sm font-bold mt-1">Sản xuất Brand Lens</div>
                <p class="text-[11px] text-white/75 mt-0.5 hidden sm:block">Chuyển hoá thành video flagship, short clips & bộ ảnh 4K.</p>
              </div>
              <div class="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-3 sm:p-3.5">
                <div class="text-[11px] font-extrabold text-[#fbe454] uppercase tracking-wider">03 · Distribute</div>
                <div class="text-xs sm:text-sm font-bold mt-1">Kết nối khách B2C</div>
                <p class="text-[11px] text-white/75 mt-0.5 hidden sm:block">Phủ sóng đúng người tìm điểm đến & đo lường hiệu quả.</p>
              </div>
            </div>

            <div class="flex flex-wrap gap-3 pt-2">
              <a
                href="#packages"
                class="px-5 py-3 rounded-full bg-[#fbe454] hover:bg-[#f2d635] text-[#1c2b12] font-extrabold text-sm transition active:scale-95 shadow-sm">
                Xem 5 Gói Dịch Vụ B2B
              </a>
              <a
                href="#brief-form"
                class="px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-sm transition active:scale-95">
                Gửi Brief nhận tư vấn
              </a>
            </div>
          </div>

          <div class="lg:col-span-5 space-y-4">
            <div class="overflow-hidden rounded-2xl sm:rounded-3xl border border-white/20 shadow-2xl bg-[#1c2b12]">
              <img
                src="/about-banner.jpg"
                alt="VINALENS - Local Stories, Through A Brand Lens"
                class="w-full h-auto aspect-[16/9] object-cover block" />
            </div>
            <div class="grid grid-cols-3 gap-2.5 text-center">
              <div class="rounded-2xl bg-black/25 border border-white/10 px-3 py-2.5">
                <div class="text-lg sm:text-xl font-black text-[#fbe454]">34 Tỉnh</div>
                <div class="text-[11px] text-white/80">Bản đồ 6 vùng</div>
              </div>
              <div class="rounded-2xl bg-black/25 border border-white/10 px-3 py-2.5">
                <div class="text-lg sm:text-xl font-black text-[#fbe454]">240+</div>
                <div class="text-[11px] text-white/80">Ảnh &amp; Lễ hội 4K</div>
              </div>
              <div class="rounded-2xl bg-black/25 border border-white/10 px-3 py-2.5">
                <div class="text-lg sm:text-xl font-black text-[#fbe454]">5 Gói</div>
                <div class="text-[11px] text-white/80">0đ – 19,9tr+</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CỬA HÀNG B2B: 5 GÓI DỊCH VỤ ĐÃ WORDING LẠI + ẢNH CONCEPT ART TỪNG GÓI -->
    <section id="packages" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div class="space-y-2 max-w-2xl">
          <span class="text-xs font-extrabold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">
            B2B Solutions &amp; Pricing Architecture
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            5 Gói Giải Pháp Thương Hiệu Địa Phương
          </h2>
          <p class="text-sm text-neutral-600 dark:text-neutral-400">
            Lộ trình từ <strong>trải nghiệm 0đ</strong>, <strong>sản xuất chủ lực</strong> đến <strong>duy trì dài hạn</strong> — giúp doanh nghiệp biết rõ mình trả bao nhiêu, nhận được tài sản truyền thông gì và kết nối tệp khách B2C ra sao.
          </p>
        </div>
        <div class="text-xs font-semibold text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-900 border border-black/[0.08] dark:border-white/10 rounded-2xl px-4 py-2.5">
          Cam kết bàn giao rõ số lượng · Tư vấn may đo theo từng vùng miền
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <article
          v-for="pkg in packages"
          :key="pkg.code"
          :class="[
            'group flex flex-col justify-between rounded-[28px] overflow-hidden border transition-all duration-300 vl-card-lift bg-white dark:bg-[#181818]',
            pkg.featured
              ? 'border-[#54713d] dark:border-[#fbe454] ring-2 ring-[#54713d]/20 dark:ring-[#fbe454]/30 shadow-lg'
              : 'border-black/[0.08] dark:border-white/[0.08] shadow-sm hover:shadow-md',
          ]">
          <div>
            <!-- Concept Art visual cho từng gói -->
            <div class="relative aspect-[16/10] overflow-hidden bg-[#233318]">
              <img
                :src="pkg.image"
                :alt="`${pkg.code} ${pkg.name}`"
                loading="lazy"
                class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              <div class="absolute inset-0 bg-gradient-to-t from-[#1b2812]/90 via-transparent to-black/25"></div>

              <div class="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                <span class="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454] border border-white/15">
                  {{ pkg.code }} / {{ pkg.tier }}
                </span>
                <span
                  v-if="pkg.featured"
                  class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-[11px] font-extrabold uppercase tracking-wide shadow">
                  Chủ lực
                </span>
              </div>

              <div class="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
                <h3 class="text-xl sm:text-2xl font-extrabold tracking-tight">{{ pkg.name }}</h3>
                <div class="text-right flex-shrink-0">
                  <div class="text-lg sm:text-xl font-black text-[#fbe454] leading-none">{{ pkg.price }}</div>
                  <div v-if="pkg.priceUnit" class="text-[11px] text-white/80 mt-0.5">{{ pkg.priceUnit }}</div>
                </div>
              </div>
            </div>

            <!-- Wording tinh gọn & Danh sách bàn giao -->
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

          <!-- Footer thẻ: Mục tiêu + Nút chọn -->
          <div class="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] space-y-3">
            <div class="text-xs text-neutral-600 dark:text-neutral-400">
              <strong class="text-[#54713d] dark:text-[#8fb573]">Mục tiêu:</strong> {{ pkg.goal }}
            </div>
            <button
              type="button"
              @click="selectPackage(pkg)"
              :class="[
                'w-full h-11 rounded-full font-bold text-sm transition active:scale-[0.98] flex items-center justify-center gap-1.5',
                pkg.featured
                  ? 'bg-[#54713d] hover:bg-[#435c30] text-white shadow-sm'
                  : 'bg-[#f2f2ed] hover:bg-[#54713d] hover:text-white dark:bg-neutral-800 dark:hover:bg-[#54713d] text-neutral-900 dark:text-white',
              ]">
              <span>{{ pkg.cta }}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </article>

        <!-- Thẻ thứ 6: Quyền lợi kết nối trực tiếp B2C -> B2B -->
        <article class="flex flex-col justify-between rounded-[28px] p-6 sm:p-7 bg-gradient-to-br from-[#233318] to-[#54713d] text-white border border-white/15 shadow-md">
          <div class="space-y-4">
            <span class="inline-block px-3 py-1 rounded-full bg-white/15 text-[#fbe454] text-[11px] font-extrabold uppercase tracking-wider">
              Điểm khác biệt của VINALENS
            </span>
            <h3 class="text-2xl font-extrabold leading-tight">
              Không chỉ quay cho đẹp — kết nối thẳng tới khán giả B2C
            </h3>
            <p class="text-sm text-white/85 leading-relaxed">
              Mọi sản phẩm thuộc gói <strong>Local Starter</strong>, <strong>Local Story</strong> hay <strong>Signature</strong> đều được gắn <strong>Business Profile &amp; Nút điều hướng</strong> đặt cạnh dòng chảy khám phá 34 tỉnh thành — nơi người dùng B2C tìm kiếm điểm đến, lễ hội và trải nghiệm thật mỗi ngày.
            </p>
            <div class="space-y-2 pt-2 text-xs text-white/90">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded bg-[#fbe454] text-[#1c2b12] font-extrabold">B2B Trả phí</span>
                <span>→ Nhận bộ phim/ảnh độc bản + Story Page</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded bg-white/20 text-white font-bold">B2C Khám phá</span>
                <span>→ Xem, lưu ghim &amp; bấm sang kênh đối tác</span>
              </div>
            </div>
          </div>

          <div class="pt-6 space-y-2.5">
            <NuxtLink
              :to="localePath('/lens')"
              class="w-full h-11 rounded-full bg-white text-[#233318] hover:bg-[#fbe454] font-bold text-sm transition flex items-center justify-center gap-1.5">
              <span>Khám phá Bản đồ 34 tỉnh</span>
              <span aria-hidden="true">→</span>
            </NuxtLink>
          </div>
        </article>
      </div>
    </section>

    <!-- ABOUT US: THE VINALENS IDENTITY (Từ 2 Concept Art Slides của bạn) -->
    <section id="about-us" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20">
      <div class="rounded-[32px] bg-[#293b1c] text-white p-6 sm:p-10 lg:p-12 border border-white/10 shadow-xl space-y-8">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/15">
          <div class="space-y-2 max-w-2xl">
            <span class="inline-block px-3 py-1 rounded-lg bg-white text-[#233318] text-xs font-black uppercase tracking-widest">
              About Us · The VINALENS Identity
            </span>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-white">
              Mỗi vùng đất, một câu chuyện thương hiệu đáng được kể trọn vẹn
            </h2>
          </div>
          <div class="flex flex-col items-start lg:items-end gap-2">
            <img src="/logo-full.png" alt="VINALENS" class="h-11 sm:h-12 w-auto object-contain" />
            <span class="text-xs italic text-[#fbe454]">Local Stories, Through A Brand Lens</span>
          </div>
        </div>

        <!-- Vision · Mission · Core Values -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div class="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-2">
            <div class="text-xs font-extrabold uppercase tracking-widest text-[#fbe454]">Vision · Tầm nhìn</div>
            <p class="text-sm text-white/90 leading-relaxed">
              Trở thành nền tảng truyền thông thị giác hàng đầu đưa câu chuyện bản địa và giá trị văn hoá Việt Nam từ 34 tỉnh thành vươn xa tới du khách và thị trường quốc tế.
            </p>
          </div>
          <div class="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-2">
            <div class="text-xs font-extrabold uppercase tracking-widest text-[#fbe454]">Mission · Sứ mệnh</div>
            <p class="text-sm text-white/90 leading-relaxed">
              Khám phá và lan toả những câu chuyện địa phương chân thực bằng nghệ thuật kể chuyện thị giác — vừa truyền cảm hứng cho khán giả B2C, vừa giúp doanh nghiệp B2B định danh thương hiệu bền vững.
            </p>
          </div>
          <div class="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-3">
            <div class="text-xs font-extrabold uppercase tracking-widest text-[#fbe454]">Core Values · Giá trị cốt lõi</div>
            <div class="flex flex-wrap gap-2">
              <span class="px-3 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-extrabold">Creativity · Sáng tạo</span>
              <span class="px-3 py-1 rounded-full bg-[#e69f28] text-white text-xs font-extrabold">Connection · Kết nối</span>
              <span class="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold">Authenticity · Chân thực</span>
              <span class="px-3 py-1 rounded-full bg-black/35 text-white text-xs font-bold border border-white/15">Cultural Appreciation · Tôn vinh văn hoá</span>
            </div>
          </div>
        </div>

        <!-- Giải nghĩa VINA + LENS -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div class="rounded-2xl bg-black/25 border border-white/10 p-5">
            <div class="text-base font-black text-[#fbe454] mb-1">VINA — Việt Nam đa bản sắc</div>
            <p class="text-xs sm:text-sm text-white/80 leading-relaxed">
              Đại diện cho dải đất 6 vùng và 34 tỉnh thành. Mỗi làng nghề, điểm đến hay doanh nghiệp địa phương đều mang một giá trị riêng xứng đáng được kể đúng tầm.
            </p>
          </div>
          <div class="rounded-2xl bg-black/25 border border-white/10 p-5">
            <div class="text-base font-black text-[#fbe454] mb-1">LENS — Lăng kính thương hiệu hình chữ S</div>
            <p class="text-xs sm:text-sm text-white/80 leading-relaxed">
              Chữ S bản đồ Việt Nam lồng trong ống kính là cam kết thu trọn từng ngóc ngách văn hoá vào một góc nhìn mới: đủ tinh tế cho người xem B2C và đủ sắc bén cho mục tiêu tăng trưởng của B2B.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- HÀNH TRÌNH KẾT NỐI B2C -> B2B & FORM GỬI BRIEF -->
    <section id="journey" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5 space-y-5">
          <span class="text-xs font-extrabold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">
            Vòng lặp B2B → B2C → B2B
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white leading-tight">
            Doanh nghiệp của bạn nhận được gì khi đồng hành cùng VINALENS?
          </h2>
          <div class="space-y-3.5">
            <div class="rounded-2xl bg-white dark:bg-[#181818] border border-black/[0.07] dark:border-white/10 p-4">
              <div class="font-bold text-sm text-[#54713d] dark:text-[#8fb573]">1. Nền tảng B2C có sẵn nhu cầu tìm kiếm theo tỉnh</div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                Khách du lịch vào VINALENS tra cứu ảnh thật &amp; lễ hội 34 tỉnh trước chuyến đi — câu chuyện của bạn đặt đúng lúc họ đang lên lịch trình.
              </p>
            </div>
            <div class="rounded-2xl bg-white dark:bg-[#181818] border border-black/[0.07] dark:border-white/10 p-4">
              <div class="font-bold text-sm text-[#54713d] dark:text-[#8fb573]">2. Bộ tài sản ảnh/video dùng lại đa kênh</div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                Toàn bộ file ảnh 4K, flagship video và short clips được bàn giao cho doanh nghiệp tái sử dụng chạy quảng cáo, website, OTA hoặc trưng bày hội chợ B2B.
              </p>
            </div>
            <div class="rounded-2xl bg-white dark:bg-[#181818] border border-black/[0.07] dark:border-white/10 p-4">
              <div class="font-bold text-sm text-[#54713d] dark:text-[#8fb573]">3. Dễ bắt đầu — Dễ nâng cấp theo doanh thu</div>
              <p class="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                Từ hồ sơ miễn phí <strong>0đ</strong> đến gói thử nghiệm <strong>4,9 triệu</strong>, chủ lực <strong>9,9 triệu</strong> và vận hành đều <strong>1,9–2,9 triệu/tháng</strong>.
              </p>
            </div>
          </div>
        </div>

        <!-- Form Gửi Brief -->
        <div id="brief-form" class="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 shadow-sm">
          <div class="mb-5">
            <span class="text-xs font-extrabold uppercase tracking-widest text-[#54713d] dark:text-[#8fb573]">Bắt đầu hợp tác</span>
            <h3 class="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white mt-1">Gửi Brief &amp; Đặt lịch tư vấn 1-1</h3>
            <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Chọn gói bạn quan tâm và điền thông tin cơ bản — VINALENS sẽ phản hồi phương án khai thác phù hợp cho địa phương của bạn.
            </p>
          </div>

          <form @submit.prevent="submitBrief" class="space-y-4">
            <div>
              <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">Gói dịch vụ B2B quan tâm</label>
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
                <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">Tên Doanh nghiệp / Thương hiệu *</label>
                <input
                  v-model="briefForm.businessName"
                  type="text"
                  required
                  placeholder="VD: Gốm Mộc An / Eco Resort Sa Pa"
                  class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]" />
              </div>
              <div>
                <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">Tỉnh / Thành phố triển khai</label>
                <select
                  v-model="briefForm.province"
                  class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]">
                  <option v-for="prov in allProvinces" :key="prov" :value="prov">{{ prov }}</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">Số điện thoại / Zalo hoặc Email liên hệ *</label>
              <input
                v-model="briefForm.contact"
                type="text"
                required
                placeholder="VD: 09xx xxx xxx hoặc brand@company.vn"
                class="w-full h-11 px-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]" />
            </div>

            <div>
              <label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1.5">Câu chuyện hoặc mục tiêu bạn muốn truyền tải</label>
              <textarea
                v-model="briefForm.goal"
                rows="3"
                placeholder="VD: Muốn làm video 2 phút kể về nghệ nhân dệt thổ cẩm & kéo khách đặt tour trải nghiệm..."
                class="w-full p-4 rounded-2xl bg-[#f3f3ef] dark:bg-neutral-800 text-sm outline-none focus:ring-2 focus:ring-[#54713d]"></textarea>
            </div>

            <button
              type="submit"
              class="w-full h-12 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white font-extrabold text-sm transition active:scale-[0.99] shadow-sm">
              Tạo bản Brief &amp; Xác nhận thông tin →
            </button>
          </form>

          <div v-if="submittedBrief" class="mt-5 rounded-2xl bg-[#54713d]/10 dark:bg-[#54713d]/25 border border-[#54713d]/30 p-4 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-extrabold text-[#54713d] dark:text-[#fbe454]">
                ✓ Đã chuẩn bị xong bản tóm tắt Brief của bạn!
              </span>
              <button
                type="button"
                @click="copyBrief"
                class="px-3 py-1 rounded-full bg-[#54713d] text-white text-[11px] font-bold hover:bg-[#435c30] transition">
                {{ copiedToast ? 'Đã sao chép ✓' : 'Sao chép Brief' }}
              </button>
            </div>
            <pre class="whitespace-pre-wrap text-xs text-neutral-700 dark:text-neutral-200 font-sans leading-relaxed">{{ submittedBrief }}</pre>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
