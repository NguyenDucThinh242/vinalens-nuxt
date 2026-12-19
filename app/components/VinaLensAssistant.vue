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
const { locale } = useI18n();
const isEn = computed(() => locale.value === 'en');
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

const STORAGE_KEY = 'vinalens-corner-chat-v2';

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

const initialGreeting = (role: ChatRole): ChatMessage => {
  if (isEn.value) {
    return {
      id: `greet-${Date.now()}`,
      sender: 'bot',
      time: nowLabel(),
      text:
        role === 'business'
          ? 'Hi Business Partner! I am the VINALENS B2B Assistant. Ask me about our 5 media packages (0 – 19.9M VND), adding your SME to the 34-Province Atlas or Ninh Binh 3D map, or posting photo/video stories.'
          : 'Hi traveler! I am the VINALENS Assistant. Ask me about Vietnam’s 34 provinces, Ninh Binh 3D map, the Heritage Passport Desk (draggable stamps, memory check-in & PNG export), or trusted local partners!',
      links:
        role === 'business'
          ? [
              { label: 'View 5 B2B packages', to: '/b2b' },
              { label: 'Business Directory', to: '/business' },
            ]
          : [
              { label: 'Heritage Passport', to: '/favorites' },
              { label: 'Ninh Binh 3D Map', to: '/lens?view=ninh-binh-3d' },
            ],
    };
  }
  return {
    id: `greet-${Date.now()}`,
    sender: 'bot',
    time: nowLabel(),
    text:
      role === 'business'
        ? 'Xin chào Đối tác Doanh nghiệp! Mình là Trợ lý B2B VINALENS. Bạn cần tư vấn 5 gói truyền thông (0đ – 19,9 triệu), gắn hồ sơ SME lên Bản đồ 34 tỉnh / Ninh Bình 3D hay cách đăng ảnh & video ngắn?'
        : 'Xin chào! Mình là Trợ lý VINALENS. Bạn muốn khám phá 34 tỉnh/thành, trải nghiệm Ninh Bình 3D, tìm hiểu Bàn Hộ Chiếu Di Sản (tem kéo thả, đóng dấu ảnh kỷ niệm & xuất PNG) hay tìm SME bản địa uy tín?',
    links:
      role === 'business'
        ? [
            { label: 'Xem 5 gói B2B', to: '/b2b' },
            { label: 'Thư mục Doanh nghiệp', to: '/business' },
          ]
        : [
            { label: 'Bàn Hộ Chiếu Di Sản', to: '/favorites' },
            { label: 'Bản đồ Ninh Bình 3D', to: '/lens?view=ninh-binh-3d' },
          ],
  };
};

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

watch(locale, () => {
  if (messages.value.length <= 1) {
    messages.value = [initialGreeting(activeRole.value)];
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
    text: isEn.value
      ? role === 'business'
        ? 'Switched to **Business (B2B)** mode. Ask about our 5 packages (0 – 19.9M VND), publishing photo/video stories, or putting your SME on the 34-Province Atlas & Ninh Binh 3D map.'
        : 'Switched to **Traveler** mode. Ask about any province (e.g., Ninh Binh, Hue, Da Nang, Hanoi...), the 3D map, or how to seal stamps & export your Heritage Passport Desk!'
      : role === 'business'
        ? 'Đã chuyển sang chế độ **Doanh nghiệp (B2B)**. Bạn có thể hỏi về gói 0đ – 19,9tr, cách đăng bài ảnh/video, gắn SME lên Bản đồ 34 tỉnh & Ninh Bình 3D hoặc gửi brief tư vấn.'
        : 'Đã chuyển sang chế độ **Khách du lịch**. Hãy hỏi về bất kỳ tỉnh nào (Ninh Bình, Huế, Đà Nẵng, Thanh Hóa...), bản đồ 3D hoặc cách đóng dấu ảnh kỷ niệm & xuất ảnh Bàn Hộ Chiếu!',
  });
};

const quickPrompts = computed(() => {
  if (isEn.value) {
    return activeRole.value === 'business'
      ? [
          'What are the 5 B2B packages?',
          'How to post photos & videos?',
          'Show me Ninh Binh 3D partners',
          'I want a quote / submit a brief',
        ]
      : [
          'How does Heritage Passport work?',
          'Explore Ninh Binh 3D map',
          'Best season to visit Da Nang?',
          'Find trusted local SMEs',
        ];
  }
  return activeRole.value === 'business'
    ? [
        'Bảng giá 5 gói B2B gồm những gì?',
        'Cách đăng ảnh & video ngắn?',
        'Đối tác trên Ninh Bình 3D gồm ai?',
        'Tôi muốn đăng ký tư vấn / gửi brief',
      ]
    : [
        'Bàn Hộ Chiếu & đóng dấu tem là gì?',
        'Bản đồ Ninh Bình 3D có gì hay?',
        'Đà Nẵng nên đi mùa nào & có gì hot?',
        'Tìm doanh nghiệp tour/lưu trú uy tín',
      ];
});

const findMatchingProvince = (qNorm: string) => {
  const direct = allProvinces.find((item) => {
    const pNorm = normalizeVi(item.province.name);
    return qNorm.includes(pNorm) || qNorm.includes(item.province.slug.replace(/-/g, ' '));
  });
  if (direct) return direct;

  if (route.path.includes('/provinces/')) {
    const slug = route.path.split('/provinces/')[1]?.split('/')[0];
    if (slug && (qNorm.includes('o day') || qNorm.includes('tinh nay') || qNorm.includes('here') || qNorm.includes('this province'))) {
      return allProvinces.find((item) => item.province.slug === slug) || null;
    }
  }
  return null;
};

const buildBotReply = (query: string): { text: string; links?: ChatLink[]; openLead?: boolean } => {
  const q = normalizeVi(query);

  // 1. Liên hệ / Tư vấn / Gửi brief
  if (
    q.includes('lien he') ||
    q.includes('tu van') ||
    q.includes('bao gia') ||
    q.includes('gui brief') ||
    q.includes('nhan tin') ||
    q.includes('so dien thoai') ||
    q.includes('zalo') ||
    q.includes('contact') ||
    q.includes('quote') ||
    q.includes('brief') ||
    q.includes('email')
  ) {
    return isEn.value
      ? {
          text: 'Leave your Phone / Email / Zalo in the **"Send a direct message to VINALENS"** form below — our B2B or local team will reply within 2–4 working hours.',
          links: [{ label: 'Open B2B Brief Form', to: '/b2b#brief-form' }],
          openLead: true,
        }
      : {
          text: 'Bạn có thể để lại SĐT / Email / Zalo ngay ở khung **"Gửi lời nhắn cho đội ngũ VINALENS"** bên dưới để phụ trách B2B hoặc điều phối địa phương phản hồi trong 2–4 giờ làm việc.',
          links: [{ label: 'Mở Form Brief B2B', to: '/b2b#brief-form' }],
          openLead: true,
        };
  }

  // 2. Bàn Hộ Chiếu Di Sản / Tem bưu chính / Xuất PNG / Đóng dấu kỷ niệm
  if (
    q.includes('ho chieu') ||
    q.includes('passport') ||
    q.includes('dong dau') ||
    q.includes('stamp') ||
    q.includes('favourite') ||
    q.includes('favorite') ||
    q.includes('da luu') ||
    q.includes('ky niem') ||
    q.includes('memory') ||
    q.includes('xuat anh') ||
    q.includes('export') ||
    q.includes('png') ||
    q.includes('tem')
  ) {
    return isEn.value
      ? {
          text:
            'The **Heritage Passport Desk (/favorites)** turns your saved places into an interactive travel archive:\n' +
            '• **Perforated postage stamps**: drag freely to arrange or stack them on the emerald desk (with a live Vietnam GMT+7 clock).\n' +
            '• **Upload your memory photo**: click **+ Add your memory** on any stamp to officially seal it with a red–gold postmark & push-pin!\n' +
            '• **Live map seal effect**: once a stamp is sealed, that province glows and receives an animated passport stamp seal on the Vietnam map.\n' +
            '• **Suggested local SMEs** appear right under the map, and you can click **Export PNG** to download your whole desk as a crisp keepsake image!',
          links: [{ label: 'Open Heritage Passport', to: '/favorites' }],
        }
      : {
          text:
            '**Bàn Hộ Chiếu Di Sản (/favorites)** giúp bạn biến các ghim đã lưu thành cuốn lưu trữ kỷ niệm sống động:\n' +
            '• **Tem bưu chính răng cưa kéo thả**: tự do di chuyển hoặc xếp chồng tem lên nhau trên bàn (có đồng hồ giờ Việt Nam GMT+7).\n' +
            '• **Tải ảnh kỷ niệm đóng dấu**: bấm **+ Ảnh kỷ niệm đóng dấu** trên tem để chính thức đóng mộc đỏ – vàng hộ chiếu & đổi ghim sang màu đỏ phát sáng!\n' +
            '• **Hiệu ứng trên bản đồ**: tỉnh nào đã có tem đóng dấu sẽ hiện dấu mộc hộ chiếu & vòng sóng lan trực tiếp trên bản đồ Việt Nam.\n' +
            '• **Gợi ý SMEs bản địa** nằm ngay dưới bản đồ, kèm nút **Xuất ảnh bàn** để tải toàn bộ khung bàn PNG về lưu giữ!',
          links: [{ label: 'Mở Bàn Hộ Chiếu', to: '/favorites' }],
        };
  }

  // 3. Bản đồ Ninh Bình 3D & đối tác Ninh Bình thật
  if (q.includes('ninh binh') || q.includes('3d') || q.includes('tam coc') || q.includes('bai dinh') || q.includes('cuc phuong')) {
    return isEn.value
      ? {
          text:
            '**Ninh Binh 3D Map** (`/lens?view=ninh-binh-3d`) is an interactive Three.js experience flying from the 2D Vietnam map down through clouds into a 45° 3D landscape:\n' +
            '• **7 golden heritage pins** (hover to preview the gallery on the right).\n' +
            '• **Real local B2B partners** shown as 3D building pins:\n' +
            '  – Tam Coc Mountain View Homestay\n' +
            '  – Bai Dinh Bamboo Coffee & Restaurant\n' +
            '  – Cuc Phuong Bungalow\n' +
            'Note: VINALENS showcases partner info & reference prices only (not a booking intermediary).',
          links: [
            { label: 'Launch Ninh Binh 3D', to: '/lens?view=ninh-binh-3d' },
            { label: 'Ninh Binh Province', to: '/provinces/ninh-binh' },
          ],
        }
      : {
          text:
            '**Bản đồ Ninh Bình 3D** (`/lens?view=ninh-binh-3d`) sử dụng Three.js bay từ bản đồ Việt Nam 2D xuyên mây xuống góc nhìn 3D 45°:\n' +
            '• **7 Pin vàng di sản** (rê chuột để xem gallery bên phải).\n' +
            '• **Đối tác B2B thật tại Ninh Bình** (khối nhà 3D xanh):\n' +
            '  – Tam Coc Mountain View Homestay\n' +
            '  – Bai Dinh Bamboo Coffee & Restaurant\n' +
            '  – Cuc Phuong Bungalow\n' +
            'Lưu ý: Hồ sơ doanh nghiệp hiển thị thông tin & bảng giá tham khảo, không trung gian đặt dịch vụ.',
          links: [
            { label: 'Mở Ninh Bình 3D', to: '/lens?view=ninh-binh-3d' },
            { label: 'Khám phá Ninh Bình', to: '/provinces/ninh-binh' },
          ],
        };
  }

  // 4. Bảng giá 5 gói B2B
  if (
    q.includes('bang gia') ||
    q.includes('5 goi') ||
    q.includes('chi phi') ||
    q.includes('bao nhieu') ||
    q.includes('goi b2b') ||
    q.includes('pricing') ||
    q.includes('package') ||
    q.includes('cost')
  ) {
    return isEn.value
      ? {
          text:
            'VINALENS offers 5 transparent B2B media packages:\n' +
            '• 01 · Local Explore (0 VND): Business Profile setup & initial story review.\n' +
            '• 02 · Local Starter (4.9M VND): 1 video (45–60s), 2 short clips, 10 photos + Story Page.\n' +
            '• 03 · Local Story (9.9M VND — flagship): Audit, 1 flagship video (2–3 min), 4 clips, 20 photos & 30-day roadmap.\n' +
            '• 04 · Local Signature (From 19.9M VND): Documentary, custom landing page & campaign by brief.\n' +
            '• 05 · Local Growth (1.9–2.9M VND/month): Content repurposing & ongoing updates.',
          links: [{ label: 'View 5 B2B packages', to: '/b2b' }],
        }
      : {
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

  // 5. Gói 0đ
  if (q.includes('0d') || q.includes('mien phi') || q.includes('local explore') || q.includes('free')) {
    return isEn.value
      ? {
          text: 'Package 01 · Local Explore (0 VND) is made for local SMEs, homestays, and craft villages: create a branded Business Profile, get a cultural storytelling review, and earn free exposure when curated.',
          links: [
            { label: 'Apply for 0 VND profile', to: '/b2b#brief-form' },
            { label: 'Business Login', to: '/login' },
          ],
        }
      : {
          text: 'Gói 01 · Local Explore (0đ) dành cho SME, homestay, làng nghề địa phương: khởi tạo hồ sơ Business Profile chuẩn nhận diện, được rà soát góc kể chuyện văn hoá và có cơ hội hiển thị miễn phí trên hệ thống khi đạt tiêu chí tuyển chọn.',
          links: [
            { label: 'Đăng ký hồ sơ 0đ', to: '/b2b#brief-form' },
            { label: 'Đăng nhập Doanh nghiệp', to: '/login' },
          ],
        };
  }

  // 6. Đăng ảnh / video ngắn / gắn SME / phân quyền
  if (
    q.includes('gan sme') ||
    q.includes('tao ho so') ||
    q.includes('dang bai') ||
    q.includes('video') ||
    q.includes('create') ||
    q.includes('upload') ||
    q.includes('manage') ||
    q.includes('post') ||
    q.includes('for you')
  ) {
    return isEn.value
      ? {
          text:
            'VINALENS supports **Traveler** & **Business** roles:\n' +
            '• **Business accounts** can publish multi-photo galleries & short videos at `/create` and manage them at `/manage-posts`.\n' +
            '• **Business Profiles** (`/business/[slug]`) display Pinterest-style media plus an info & reference price tab (no intermediary booking).\n' +
            '• **Traveler accounts** browse, save pins, seal Heritage Passport stamps, and comment.',
          links: [
            { label: 'Login / Create account', to: '/login' },
            { label: 'Create post', to: '/create' },
          ],
        }
      : {
          text:
            'VINALENS phân quyền rõ ràng 2 vai trò **Khách du lịch** & **Doanh nghiệp**:\n' +
            '• **Doanh nghiệp** có thể đăng nhiều ảnh & video ngắn kiểu Pinterest tại `/create` và quản lý tại `/manage-posts`.\n' +
            '• **Hồ sơ Doanh nghiệp** (`/business/[slug]`) có tab **Đã tạo** và tab **Thông tin & Bảng giá tham khảo** (không trung gian đặt dịch vụ).\n' +
            '• **Khách du lịch** xem, lưu ghim, đóng dấu ảnh kỷ niệm tại Bàn Hộ Chiếu và bình luận.',
          links: [
            { label: 'Đăng nhập / Tạo TK', to: '/login' },
            { label: 'Đăng bài mới', to: '/create' },
          ],
        };
  }

  // 7. Tỉnh thành cụ thể trong 34 tỉnh
  const matchedProv = findMatchingProvince(q);
  if (matchedProv) {
    const spots = matchedProv.province.highlights.slice(0, 3).map((s) => `• ${s.name}: ${s.desc}`).join('\n');
    return isEn.value
      ? {
          text:
            `${matchedProv.province.name} (${matchedProv.region.name}):\n` +
            `Highlights:\n${spots}\n` +
            `Best time: ${matchedProv.province.bestTime} · Access: ${matchedProv.province.transport}`,
          links: [
            { label: `Explore ${matchedProv.province.name}`, to: `/provinces/${matchedProv.province.slug}` },
            { label: 'View on Atlas', to: '/lens' },
          ],
        }
      : {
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

  // 8. Làng nghề / Doanh nghiệp SMEs
  if (q.includes('lang nghe') || q.includes('gom') || q.includes('thu cong') || q.includes('sme') || q.includes('doanh nghiep') || q.includes('craft') || q.includes('partner') || q.includes('business')) {
    return isEn.value
      ? {
          text: 'Explore our curated network of local SME partners, homestays, craft villages, and cafes across Vietnam — or filter by theme on the 34-Province Atlas.',
          links: [
            { label: 'Partner Directory', to: '/business' },
            { label: '34-Province Atlas', to: '/lens' },
          ],
        }
      : {
          text: 'Bạn có thể khám phá mạng lưới Doanh nghiệp hợp tác (homestay, ẩm thực, làng nghề...) hoặc lọc theo chủ đề trên Bản đồ 34 tỉnh/thành VINALENS.',
          links: [
            { label: 'Doanh nghiệp hợp tác', to: '/business' },
            { label: 'Bản đồ 34 tỉnh', to: '/lens' },
          ],
        };
  }

  // 9. Bản đồ 34 tỉnh
  if (q.includes('ban do') || q.includes('34 tinh') || q.includes('trien lam') || q.includes('atlas') || q.includes('map')) {
    return isEn.value
      ? {
          text: 'The **34-Province Digital Atlas** (including Hoang Sa & Truong Sa Archipelagos) lets you filter by 6 regions, explore province galleries, and click **Ninh Binh 3D →** to launch the interactive 3D map.',
          links: [
            { label: 'Open Digital Atlas', to: '/lens' },
            { label: 'Ninh Binh 3D', to: '/lens?view=ninh-binh-3d' },
          ],
        }
      : {
          text: 'Bản đồ Số **34 Tỉnh/Thành** (tích hợp Quần đảo Hoàng Sa & Trường Sa) cho phép chọn nhanh 6 Vùng miền, xem tổng quan vùng/tỉnh và bấm **Ninh Bình 3D →** để bay vào bản đồ 3D tương tác.',
          links: [
            { label: 'Mở Bản đồ Số', to: '/lens' },
            { label: 'Ninh Bình 3D', to: '/lens?view=ninh-binh-3d' },
          ],
        };
  }

  // Fallback
  if (isEn.value) {
    return activeRole.value === 'business'
      ? {
          text: 'Got your question! For custom regional campaigns, video production quotes, or adding your SME to the 34-Province Atlas, open the direct inquiry form below.',
          links: [
            { label: 'B2B Pricing', to: '/b2b' },
            { label: 'Submit Brief', to: '/b2b#brief-form' },
          ],
          openLead: true,
        }
      : {
          text: 'Try asking about a province (Ninh Binh, Hanoi, Hue, Da Nang...), the **Ninh Binh 3D map**, or how to **seal stamps & export PNG on the Heritage Passport Desk**!',
          links: [
            { label: 'Heritage Passport', to: '/favorites' },
            { label: '34-Province Atlas', to: '/lens' },
          ],
        };
  }
  return activeRole.value === 'business'
    ? {
        text: 'Mình đã ghi nhận câu hỏi của bạn! Nếu bạn cần trao đổi riêng về chiến dịch truyền thông vùng miền, báo giá quay dựng hoặc chèn hồ sơ SME vào Bản đồ 34 tỉnh, bạn có thể gửi lời nhắn trực tiếp cho đội ngũ VINALENS nhé.',
        links: [
          { label: 'Xem Bảng giá B2B', to: '/b2b' },
          { label: 'Gửi Brief dự án', to: '/b2b#brief-form' },
        ],
        openLead: true,
      }
    : {
        text: 'Bạn thử hỏi về tên một tỉnh/thành (Hà Nội, Ninh Bình, Thanh Hóa, Đà Nẵng, Huế...), **Bản đồ Ninh Bình 3D**, hoặc cách **đóng dấu ảnh kỷ niệm & xuất PNG trên Bàn Hộ Chiếu** nhé!',
        links: [
          { label: 'Bàn Hộ Chiếu', to: '/favorites' },
          { label: 'Khám phá 34 tỉnh', to: '/lens' },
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
  }, 160);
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
    leadError.value = isEn.value
      ? 'Please enter your Phone / Email / Zalo and your question.'
      : 'Vui lòng nhập SĐT / Email / Zalo và nội dung câu hỏi.';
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
      text: isEn.value
        ? `Received your inquiry from ${leadName.value.trim() || 'you'} (${leadContact.value.trim()})! Our VINALENS team will get back to you shortly.`
        : `Đã nhận câu hỏi từ ${leadName.value.trim() || 'bạn'} (${leadContact.value.trim()})! Đội ngũ VINALENS sẽ phản hồi sớm nhất.`,
    });
    leadName.value = '';
    leadContact.value = '';
    leadNote.value = '';
    setTimeout(() => {
      showLeadForm.value = false;
      leadSuccess.value = false;
    }, 1500);
  } catch {
    leadError.value = isEn.value ? 'Could not send right now, please try again.' : 'Không thể gửi lúc này, vui lòng thử lại.';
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
        :aria-label="isEn ? 'VINALENS Q&A Chat' : 'Hộp thoại hỏi đáp VINALENS'"
        class="w-[calc(100vw-24px)] sm:w-[390px] max-h-[76vh] md:max-h-[580px] flex flex-col rounded-[26px] bg-white dark:bg-[#181a17] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden">
        <!-- Header -->
        <div class="bg-[#54713d] dark:bg-[#3f572c] text-white px-4 py-3.5 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-full bg-[#fbe454] text-[#1c2b12] flex items-center justify-center font-black text-xs flex-shrink-0">
                VL
              </div>
              <div class="min-w-0">
                <div class="text-sm font-extrabold leading-tight truncate">
                  {{ isEn ? 'VINALENS Q&A' : 'Hỏi đáp VINALENS' }}
                </div>
                <div class="text-[11px] text-white/80 flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-[#fbe454] inline-block"></span>
                  <span>{{ isEn ? 'Traveler & B2B Assistant' : 'Hỗ trợ Doanh nghiệp & Khách du lịch' }}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                @click="clearChat"
                :title="isEn ? 'Reset chat' : 'Làm mới hội thoại'"
                :aria-label="isEn ? 'Reset chat' : 'Làm mới hội thoại'"
                class="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-xs transition">
                ↻
              </button>
              <button
                type="button"
                @click="isOpen = false"
                :title="isEn ? 'Minimize' : 'Thu gọn'"
                :aria-label="isEn ? 'Close chat' : 'Đóng hộp thoại chat'"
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
              {{ isEn ? 'Traveler' : 'Khách du lịch' }}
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
              {{ isEn ? 'Business (B2B)' : 'Doanh nghiệp (B2B)' }}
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
                {{ isEn ? 'Send a direct message to VINALENS' : 'Gửi câu hỏi trực tiếp cho đội ngũ VINALENS' }}
              </div>
              <button
                type="button"
                @click="showLeadForm = false"
                class="text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-white">
                {{ isEn ? 'Close' : 'Đóng' }}
              </button>
            </div>

            <input
              v-model="leadName"
              type="text"
              :placeholder="isEn ? 'Your name / Business name (optional)' : 'Tên bạn / Tên doanh nghiệp (không bắt buộc)'"
              class="w-full h-8 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
            <input
              v-model="leadContact"
              type="text"
              :placeholder="isEn ? 'Phone, Zalo or Email *' : 'SĐT, Zalo hoặc Email nhận phản hồi *'"
              class="w-full h-8 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d]" />
            <textarea
              v-model="leadNote"
              rows="2"
              :placeholder="isEn ? 'How can we help? (e.g., Local Story quote for a Hue resort)...' : 'Nội dung bạn muốn hỏi (vd: Báo giá gói Local Story cho resort ở Huế)...'"
              class="w-full p-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs outline-none focus:ring-2 focus:ring-[#54713d] resize-none"></textarea>

            <p v-if="leadError" class="text-[11px] font-semibold text-red-600 dark:text-red-400">{{ leadError }}</p>
            <p v-if="leadSuccess" class="text-[11px] font-semibold text-[#54713d] dark:text-[#fbe454]">
              {{ isEn ? 'Sent successfully!' : 'Đã gửi thành công!' }}
            </p>

            <button
              type="button"
              :disabled="leadSending"
              @click="submitLead"
              class="w-full py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white text-xs font-extrabold transition">
              {{ leadSending ? (isEn ? 'Sending…' : 'Đang gửi…') : (isEn ? 'Send inquiry →' : 'Gửi câu hỏi ngay →') }}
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
              {{ isEn ? '✉ Message Admin' : '✉ Nhắn cho Admin' }}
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
                isEn
                  ? activeRole === 'business'
                    ? 'Ask B2B pricing, posting, 3D map…'
                    : 'Ask about provinces, passport desk, 3D…'
                  : activeRole === 'business'
                    ? 'Hỏi bảng giá B2B, đăng bài, 3D…'
                    : 'Hỏi tên tỉnh, bàn hộ chiếu, 3D…'
              "
              :aria-label="isEn ? 'Type your question for VINALENS' : 'Nhập câu hỏi cho VINALENS'"
              class="flex-1 h-9 px-3.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white outline-none focus:ring-2 focus:ring-[#54713d]" />
            <button
              type="submit"
              :aria-label="isEn ? 'Send message' : 'Gửi tin nhắn'"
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
      :aria-label="isEn ? 'Open VINALENS Q&A assistant' : 'Mở khung chat tư vấn Du khách và Doanh nghiệp'"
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
        <span class="text-xs font-extrabold">{{ isEn ? 'VINALENS Q&A' : 'Hỏi đáp VINALENS' }}</span>
        <span class="text-[10px] text-[#fbe454] font-semibold">{{ isEn ? 'Traveler & B2B' : 'Du khách & B2B' }}</span>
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
