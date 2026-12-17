<!--app/components/VinaLensAssistant.vue-->
<script setup lang="ts">
import { getAllAtlasProvinces } from '~/data/atlasCatalog';

type ChatRole = 'tourist' | 'business';

interface ChatLink {
  label: string;
  to: string;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  links?: ChatLink[];
  time: string;
}

const route = useRoute();
const localePath = useLocalePath();
const { isBusiness } = useAccountRole();

const allProvinces = getAllAtlasProvinces();

const isOpen = ref(false);
const hasUnread = ref(true);
const activeRole = ref<ChatRole>('tourist');
const inputText = ref('');
const showLeadForm = ref(false);
const messagesEl = ref<HTMLElement | null>(null);

const leadName = ref('');
const leadContact = ref('');
const leadNote = ref('');
const leadSending = ref(false);
const leadSuccess = ref(false);
const leadError = ref('');

const STORAGE_KEY = 'vinalens-corner-chat-v1';

const nowLabel = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const normalizeVi = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

const initialGreeting = (role: ChatRole): ChatMessage => ({
  id: `greet-${Date.now()}`,
  sender: 'bot',
  time: nowLabel(),
  text:
    role === 'business'
      ? 'Xin chào Đối tác Doanh nghiệp! Mình là Trợ lý B2B VINALENS. Bạn cần tư vấn bảng giá 5 gói truyền thông (từ 0đ – 19,9 triệu), gắn hồ sơ SME lên Bản đồ 34 tỉnh hay đặt lịch quay dựng?'
      : 'Xin chào! Mình là Trợ lý Du lịch VINALENS. Bạn muốn khám phá danh thắng 34 tỉnh/thành, tìm mùa đẹp để đi hay kết nối homestay, làng nghề và tour bản địa uy tín?',
  links:
    role === 'business'
      ? [
          { label: 'Xem 5 gói B2B', to: '/b2b' },
          { label: 'Thư mục Doanh nghiệp', to: '/business' },
        ]
      : [
          { label: 'Mở Bản đồ 34 tỉnh', to: '/lens' },
          { label: 'Xem Doanh nghiệp', to: '/business' },
        ],
});

const messages = ref<ChatMessage[]>([initialGreeting('tourist')]);

onMounted(() => {
  if (isBusiness.value) {
    activeRole.value = 'business';
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        messages.value = parsed.slice(-30);
        return;
      }
    }
  } catch {}
  messages.value = [initialGreeting(activeRole.value)];
});

watch(isBusiness, (val) => {
  if (val && messages.value.length <= 1) {
    activeRole.value = 'business';
    messages.value = [initialGreeting('business')];
  }
});

watch(
  messages,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val.slice(-30)));
    } catch {}
    nextTick(() => {
      if (messagesEl.value) {
        messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
      }
    });
  },
  { deep: true }
);

watch(showLeadForm, (val) => {
  if (val) {
    nextTick(() => {
      if (messagesEl.value) {
        messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
      }
    });
  }
});

const toggleOpen = () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    hasUnread.value = false;
    nextTick(() => {
      if (messagesEl.value) {
        messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
      }
    });
  }
};

const switchRole = (role: ChatRole) => {
  if (activeRole.value === role) return;
  activeRole.value = role;
  messages.value.push({
    id: `role-${Date.now()}`,
    sender: 'bot',
    time: nowLabel(),
    text:
      role === 'business'
        ? 'Đã chuyển sang chế độ **Doanh nghiệp (B2B)**. Bạn có thể hỏi về gói 0đ – 19,9tr, cách đưa bộ ảnh thương hiệu lên VINALENS hoặc gửi yêu cầu báo giá trực tiếp.'
        : 'Đã chuyển sang chế độ **Khách du lịch**. Hãy nhập tên một tỉnh/thành (ví dụ: *Thanh Hóa, Huế, Đà Nẵng, Hà Nội...*) để mình gợi ý danh thắng và SME bản địa!',
  });
};

const quickPrompts = computed(() =>
  activeRole.value === 'business'
    ? [
        'Bảng giá 5 gói B2B gồm những gì?',
        'Gói 0đ Local Explore có điều kiện gì?',
        'Cách gắn SME vào Bản đồ 34 tỉnh?',
        'Tôi muốn đăng ký tư vấn / gửi brief',
      ]
    : [
        'Thanh Hóa có danh lam thắng cảnh nào?',
        'Đà Nẵng nên đi mùa nào & có gì hot?',
        'Làng nghề & gốm đỏ có ở đâu?',
        'Tìm doanh nghiệp tour/lưu trú uy tín',
      ]
);

const findMatchingProvince = (qNorm: string) => {
  // Kiểm tra tên tỉnh có trong câu hỏi hoặc tỉnh đang xem trên route /provinces/[slug]
  const direct = allProvinces.find((item) => {
    const pNorm = normalizeVi(item.province.name);
    return qNorm.includes(pNorm) || qNorm.includes(item.province.slug.replace(/-/g, ' '));
  });
  if (direct) return direct;

  if (route.path.includes('/provinces/')) {
    const slug = route.path.split('/provinces/')[1]?.split('/')[0];
    if (slug && (qNorm.includes('o day') || qNorm.includes('tinh nay') || qNorm.includes('dia diem'))) {
      return allProvinces.find((item) => item.province.slug === slug) || null;
    }
  }
  return null;
};

const buildBotReply = (query: string): { text: string; links?: ChatLink[]; openLead?: boolean } => {
  const q = normalizeVi(query);

  if (
    q.includes('lien he') ||
    q.includes('tu van') ||
    q.includes('bao gia') ||
    q.includes('gui brief') ||
    q.includes('nhan tin') ||
    q.includes('so dien thoai') ||
    q.includes('zalo')
  ) {
    return {
      text: 'Bạn có thể để lại SĐT / Email / Zalo ngay ở khung **"Gửi lời nhắn cho đội ngũ VINALENS"** bên dưới để phụ trách B2B hoặc điều phối địa phương phản hồi trong 2–4 giờ làm việc.',
      links: [{ label: 'Mở Form Brief B2B', to: '/b2b#brief-form' }],
      openLead: true,
    };
  }

  if (q.includes('bang gia') || q.includes('5 goi') || q.includes('chi phi') || q.includes('bao nhieu') || q.includes('goi b2b')) {
    return {
      text:
        'VINALENS hiện có 5 gói B2B rõ ràng theo từng giai đoạn:\n' +
        '• 01 · Local Explore (0đ): Mở hồ sơ Business Profile & đánh giá câu chuyện sơ bộ.\n' +
        '• 02 · Local Starter (4,9 triệu): 01 video 45–60s, 02 short clips, 10 ảnh + Story Page.\n' +
        '• 03 · Local Story (9,9 triệu — chủ lực): Audit, 01 flagship 2–3 phút, 04 clips, 20 ảnh & roadmap 30 ngày.\n' +
        '• 04 · Local Signature (Từ 19,9 triệu): Phim tài liệu, landing page riêng & chiến dịch theo brief.\n' +
        '• 05 · Local Growth (1,9–2,9 triệu/tháng): Tái khai thác nội dung & cập nhật định kỳ.',
      links: [{ label: 'Xem chi tiết 5 gói B2B', to: '/b2b' }],
    };
  }

  if (q.includes('0d') || q.includes('mien phi') || q.includes('local explore')) {
    return {
      text: 'Gói 01 · Local Explore (0đ) dành cho SME, homestay, làng nghề địa phương: khởi tạo hồ sơ Business Profile chuẩn nhận diện, được rà soát góc kể chuyện văn hoá và có cơ hội hiển thị miễn phí trên hệ thống khi đạt tiêu chí tuyển chọn.',
      links: [
        { label: 'Đăng ký hồ sơ 0đ', to: '/b2b#brief-form' },
        { label: 'Đăng nhập Doanh nghiệp', to: '/login' },
      ],
    };
  }

  if (q.includes('gan sme') || q.includes('tao ho so') || q.includes('dang bai') || q.includes('for you')) {
    return {
      text: 'Để xuất hiện trên Bản đồ 34 tỉnh & trang Doanh nghiệp (/brands): bạn chỉ cần đăng ký tài khoản vai trò "Doanh nghiệp" tại /login hoặc gửi bộ ảnh thương hiệu + brief ở trang Hợp tác B2B. Tài khoản Khách du lịch chỉ xem, lưu và bình luận để giữ luồng nội dung sạch và chuyên nghiệp.',
      links: [
        { label: 'Đăng nhập / Tạo TK Doanh nghiệp', to: '/login' },
        { label: 'Xem Thư mục Doanh nghiệp', to: '/business' },
      ],
    };
  }

  const matchedProv = findMatchingProvince(q);
  if (matchedProv) {
    const spots = matchedProv.province.highlights.slice(0, 3).map((s) => `• ${s.name}: ${s.desc}`).join('\n');

    return {
      text:
        `${matchedProv.province.name} (${matchedProv.region.name}):\n` +
        `Thắng cảnh nổi bật:\n${spots}\n` +
        `Mùa đẹp: ${matchedProv.province.bestTime} · Di chuyển: ${matchedProv.province.transport}`,
      links: [
        { label: `Triển lãm ${matchedProv.province.name}`, to: `/provinces/${matchedProv.province.slug}` },
        { label: 'Xem trên Bản đồ', to: '/lens' },
      ],
    };
  }

  if (q.includes('lang nghe') || q.includes('gom') || q.includes('thu cong') || q.includes('sme') || q.includes('doanh nghiep')) {
    return {
      text: 'Bạn có thể khám phá mạng lưới Doanh nghiệp hợp tác hoặc lọc theo chủ đề "Làng nghề" trên Bản đồ 34 tỉnh/thành VINALENS.',
      links: [
        { label: 'Doanh nghiệp hợp tác', to: '/business' },
        { label: 'Lọc Làng nghề trên Bản đồ', to: '/lens' },
      ],
    };
  }

  if (q.includes('ban do') || q.includes('34 tinh') || q.includes('trien lam')) {
    return {
      text: 'Bản đồ Số 34 Tỉnh/Thành (tích hợp Quần đảo Hoàng Sa & Trường Sa) cho phép lọc theo Di sản, Làng nghề, Văn hóa, Ẩm thực, Thiên nhiên, Lễ hội và mở Triển lãm 7 không gian cho từng tỉnh.',
      links: [{ label: 'Mở Bản đồ Số', to: '/lens' }],
    };
  }

  return activeRole.value === 'business'
    ? {
        text: 'Mình đã ghi nhận câu hỏi của bạn! Nếu bạn cần trao đổi riêng về chiến dịch truyền thông vùng miền, báo giá quay dựng hoặc chèn hồ sơ SME vào Bản đồ 34 tỉnh, bạn có thể mở khung gửi lời nhắn trực tiếp cho đội ngũ VINALENS nhé.',
        links: [
          { label: 'Xem Bảng giá B2B', to: '/b2b' },
          { label: 'Gửi Brief dự án', to: '/b2b#brief-form' },
        ],
        openLead: true,
      }
    : {
        text: 'Bạn thử gõ tên một tỉnh/thành cụ thể (như Hà Nội, Ninh Bình, Thanh Hóa, Đà Nẵng, Huế, Vĩnh Long...) hoặc hỏi về mùa đẹp, làng nghề hay doanh nghiệp bản địa — mình sẽ gợi ý thông tin và đường dẫn trực tiếp cho bạn!',
        links: [
          { label: 'Khám phá 34 tỉnh', to: '/lens' },
          { label: 'Xem Doanh nghiệp', to: '/business' },
        ],
      };
};

const sendMessage = (customText?: string) => {
  const txt = (customText ?? inputText.value).trim();
  if (!txt) return;

  messages.value.push({
    id: `u-${Date.now()}`,
    sender: 'user',
    text: txt,
    time: nowLabel(),
  });
  if (!customText) inputText.value = '';

  const reply = buildBotReply(txt);
  setTimeout(() => {
    messages.value.push({
      id: `b-${Date.now()}`,
      sender: 'bot',
      text: reply.text,
      links: reply.links,
      time: nowLabel(),
    });
    if (reply.openLead) {
      showLeadForm.value = true;
    }
  }, 180);
};

const clearChat = () => {
  messages.value = [initialGreeting(activeRole.value)];
  showLeadForm.value = false;
  leadSuccess.value = false;
  leadError.value = '';
};

const submitLead = async () => {
  leadError.value = '';
  leadSuccess.value = false;
  if (!leadContact.value.trim() || !leadNote.value.trim()) {
    leadError.value = 'Vui lòng nhập SĐT / Email / Zalo và nội dung câu hỏi.';
    return;
  }
  leadSending.value = true;
  try {
    await $fetch('/api/chat-inquiry', {
      method: 'POST',
      body: {
        role: activeRole.value,
        name: leadName.value.trim(),
        contact: leadContact.value.trim(),
        topic: activeRole.value === 'business' ? 'b2b-consultation' : 'travel-inquiry',
        message: leadNote.value.trim(),
        page: route.fullPath,
      },
    });
    leadSuccess.value = true;
    messages.value.push({
      id: `inq-${Date.now()}`,
      sender: 'bot',
      time: nowLabel(),
      text: `Đã nhận câu hỏi từ ${leadName.value.trim() || 'bạn'} (${leadContact.value.trim()})! Đội ngũ VINALENS sẽ phản hồi sớm nhất.`,
    });
    leadName.value = '';
    leadContact.value = '';
    leadNote.value = '';
    setTimeout(() => {
      showLeadForm.value = false;
      leadSuccess.value = false;
    }, 1500);
  } catch {
    leadError.value = 'Không thể gửi lúc này, vui lòng thử lại.';
  } finally {
    leadSending.value = false;
  }
};
</script>

<template>
  <div class="fixed right-3 sm:right-5 bottom-[74px] md:bottom-5 z-50 flex flex-col items-end gap-2.5">
    <!-- Cửa sổ Chat mở ra ở góc phải -->
    <Transition name="dropdown">
      <section
        v-if="isOpen"
        aria-label="Hộp thoại hỏi đáp VINALENS"
        class="w-[calc(100vw-24px)] sm:w-[390px] max-h-[76vh] md:max-h-[580px] flex flex-col rounded-[26px] bg-white dark:bg-[#181a17] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden">
        <!-- Header -->
        <div class="bg-[#54713d] dark:bg-[#3f572c] text-white px-4 py-3.5 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-full bg-[#fbe454] text-[#1c2b12] flex items-center justify-center font-black text-xs flex-shrink-0">
                VL
              </div>
              <div class="min-w-0">
                <div class="text-sm font-extrabold leading-tight truncate">Hỏi đáp VINALENS</div>
                <div class="text-[11px] text-white/80 flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-[#fbe454] inline-block"></span>
                  <span>Hỗ trợ Doanh nghiệp &amp; Khách du lịch</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                @click="clearChat"
                title="Làm mới hội thoại"
                aria-label="Làm mới hội thoại"
                class="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-xs transition">
                ↻
              </button>
              <button
                type="button"
                @click="isOpen = false"
                title="Thu gọn"
                aria-label="Đóng hộp thoại chat"
                class="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-sm font-bold transition">
                ✕
              </button>
            </div>
          </div>

          <!-- Chọn đối tượng hỏi -->
          <div class="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-black/20">
            <button
              type="button"
              @click="switchRole('tourist')"
              :class="[
                'py-1.5 rounded-full text-[11px] font-extrabold transition',
                activeRole === 'tourist'
                  ? 'bg-[#fbe454] text-[#1c2b12] shadow-sm'
                  : 'text-white/85 hover:text-white',
              ]">
              Khách du lịch
            </button>
            <button
              type="button"
              @click="switchRole('business')"
              :class="[
                'py-1.5 rounded-full text-[11px] font-extrabold transition',
                activeRole === 'business'
                  ? 'bg-[#fbe454] text-[#1c2b12] shadow-sm'
                  : 'text-white/85 hover:text-white',
              ]">
              Doanh nghiệp (B2B)
            </button>
          </div>
        </div>

        <!-- Danh sách tin nhắn -->
        <div
          ref="messagesEl"
          class="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-[#f7f6f1] dark:bg-[#121411] min-h-[220px]">
          <div
            v-for="msg in messages"
            :key="msg.id"
            :class="['flex flex-col gap-1', msg.sender === 'user' ? 'items-end' : 'items-start']">
            <div
              :class="[
                'max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line',
                msg.sender === 'user'
                  ? 'bg-[#54713d] text-white rounded-br-sm'
                  : 'bg-white dark:bg-[#20231e] text-neutral-800 dark:text-neutral-100 border border-black/[0.06] dark:border-white/10 rounded-bl-sm shadow-sm',
              ]">
              {{ msg.text }}
            </div>

            <div v-if="msg.links?.length" class="flex flex-wrap gap-1.5 max-w-[88%]">
              <NuxtLink
                v-for="lnk in msg.links"
                :key="lnk.to + lnk.label"
                :to="localePath(lnk.to)"
                @click="isOpen = false"
                class="px-2.5 py-1 rounded-full bg-[#54713d]/10 dark:bg-[#fbe454]/15 text-[#54713d] dark:text-[#fbe454] hover:bg-[#54713d] hover:text-white dark:hover:bg-[#fbe454] dark:hover:text-[#1c2b12] text-[11px] font-bold transition">
                {{ lnk.label }} →
              </NuxtLink>
            </div>

            <span class="text-[10px] text-neutral-400 px-1">{{ msg.time }}</span>
          </div>

          <!-- Form để lại lời nhắn trực tiếp cho đội ngũ -->
          <div
            v-if="showLeadForm"
            class="rounded-2xl bg-white dark:bg-[#20231e] border border-[#54713d]/35 dark:border-[#fbe454]/30 p-3.5 space-y-2.5 shadow-sm">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-extrabold text-[#54713d] dark:text-[#fbe454]">
                Gửi câu hỏi trực tiếp cho đội ngũ VINALENS
              </div>
              <button
                type="button"
                @click="showLeadForm = false"
                class="text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-white">
                Đóng
              </button>
            </div>

            <input
              v-model="leadName"
              type="text"
              placeholder="Tên bạn / Tên doanh nghiệp (không bắt buộc)"
              class="w-full h-8 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
            <input
              v-model="leadContact"
              type="text"
              placeholder="SĐT, Zalo hoặc Email nhận phản hồi *"
              class="w-full h-8 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
            <textarea
              v-model="leadNote"
              rows="2"
              placeholder="Nội dung bạn muốn hỏi (vd: Báo giá gói Local Story cho resort ở Huế)..."
              class="w-full p-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d] resize-none"></textarea>

            <p v-if="leadError" class="text-[11px] font-semibold text-red-600 dark:text-red-400">{{ leadError }}</p>
            <p v-if="leadSuccess" class="text-[11px] font-semibold text-[#54713d] dark:text-[#fbe454]">
              Đã gửi thành công!
            </p>

            <button
              type="button"
              :disabled="leadSending"
              @click="submitLead"
              class="w-full py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white text-xs font-extrabold transition">
              {{ leadSending ? 'Đang gửi…' : 'Gửi câu hỏi ngay →' }}
            </button>
          </div>
        </div>

        <!-- Gợi ý nhanh + Nút chuyển sang hỏi nhân viên -->
        <div class="px-3 py-2 bg-white dark:bg-[#181a17] border-t border-black/[0.06] dark:border-white/10 space-y-2">
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              @click="showLeadForm = !showLeadForm"
              class="px-2.5 py-1 rounded-full bg-[#fbe454]/25 text-[#344825] dark:text-[#fbe454] border border-[#54713d]/25 text-[11px] font-extrabold whitespace-nowrap flex-shrink-0 hover:bg-[#fbe454]/40 transition">
              ✉ Nhắn cho Admin
            </button>
            <button
              v-for="qp in quickPrompts"
              :key="qp"
              type="button"
              @click="sendMessage(qp)"
              class="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-[#54713d]/10 text-neutral-700 dark:text-neutral-200 text-[11px] font-semibold whitespace-nowrap flex-shrink-0 transition">
              {{ qp }}
            </button>
          </div>

          <form @submit.prevent="sendMessage()" class="flex items-center gap-2">
            <input
              v-model="inputText"
              type="text"
              :placeholder="
                activeRole === 'business'
                  ? 'Hỏi bảng giá B2B, gắn SME lên bản đồ…'
                  : 'Hỏi tên tỉnh (Huế, Thanh Hóa…), mùa đẹp…'
              "
              aria-label="Nhập câu hỏi cho VINALENS"
              class="flex-1 h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white outline-none focus:ring-2 focus:ring-[#54713d]" />
            <button
              type="submit"
              aria-label="Gửi tin nhắn"
              class="w-9 h-9 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white flex items-center justify-center flex-shrink-0 transition active:scale-95">
              <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M22 2 11 13" />
                <path d="m22 2-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        </div>
      </section>
    </Transition>

    <!-- Nút mở Chat nổi góc phải -->
    <button
      type="button"
      @click="toggleOpen"
      :aria-expanded="isOpen"
      aria-label="Mở khung chat tư vấn Du khách và Doanh nghiệp"
      class="group relative flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] dark:bg-[#476133] dark:hover:bg-[#54713d] text-white shadow-xl border border-white/20 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbe454]">
      <span class="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#fbe454] text-[#1c2b12]">
        <svg v-if="!isOpen" viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <svg v-else viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
        <span
          v-if="hasUnread && !isOpen"
          class="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-red-500 ring-2 ring-[#54713d]"></span>
      </span>
      <span class="hidden sm:flex flex-col text-left leading-tight">
        <span class="text-xs font-extrabold">Hỏi đáp VINALENS</span>
        <span class="text-[10px] text-[#fbe454] font-semibold">Du khách &amp; B2B</span>
      </span>
    </button>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
