export interface DemoStoryboardScene {
  timecode: string;
  shotTitle: string;
  visualNote: string;
  channel: string;
}

export interface DemoStorySection {
  label: string;
  headline: string;
  body: string;
}

export interface DemoReportMetric {
  label: string;
  value: string;
  note: string;
}

export interface B2BPackageDemo {
  isIllustrativeDemo: true;
  headline: string;
  subtitle: string;
  sampleProfile: {
    displayName: string;
    sector: string;
    province: string;
    storyScore: string;
    summary: string;
    contentAngle: string[];
  };
  videoDeliverables: DemoStoryboardScene[];
  storyPagePreview: DemoStorySection[];
  analyticsReport: DemoReportMetric[];
  roadmapHighlights: string[];
}

export interface B2BPackage {
  code: string;
  slug: string;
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
  demo: B2BPackageDemo;
}

export const B2B_PACKAGES: B2BPackage[] = [
  {
    code: '01',
    slug: 'local-explore',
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
    demo: {
      isIllustrativeDemo: true,
      headline: 'Minh hoạ Bàn giao Gói 01 · Local Explore (0đ)',
      subtitle:
        'Bản xem trước những gì doanh nghiệp nhận được khi khởi tạo hồ sơ 0đ: khung Business Profile chuẩn Traveloka/Booking + bảng đánh giá câu chuyện sơ bộ.',
      sampleProfile: {
        displayName: '[Ví dụ minh hoạ] Xưởng Thủ Công Bản Địa',
        sector: 'Làng nghề & Trải nghiệm văn hoá',
        province: 'Huế · Bắc Trung Bộ',
        storyScore: '8.4 / 10 — Độ khớp Bản sắc Vùng',
        summary:
          'Hồ sơ nhận diện chuẩn giúp doanh nghiệp xuất hiện gọn đẹp kèm thông tin địa phương, toạ độ khu vực lân cận, bảng giá dịch vụ và nút đặt lịch/liên hệ cho khách B2C.',
        contentAngle: [
          'Góc 01: Quy trình làm nghề thủ công 3 thế hệ kết nối với điểm đến di sản lân cận',
          'Góc 02: Trải nghiệm thực hành 60 phút dành cho khách du lịch tự túc & đoàn gia đình',
          'Góc 03: Sản phẩm mang về gọn nhẹ gắn câu chuyện vùng đất Bắc Trung Bộ',
        ],
      },
      videoDeliverables: [
        {
          timecode: 'Chẩn đoán 01',
          shotTitle: 'Định vị điểm chạm văn hoá cốt lõi',
          visualNote: 'Tách rõ giá trị di sản/làng nghề mà du khách nhớ nhất thay vì liệt kê tiện ích chung chung.',
          channel: 'Hồ sơ Audit PDF',
        },
        {
          timecode: 'Chẩn đoán 02',
          shotTitle: 'Đề xuất 03 định dạng nội dung khởi đầu',
          visualNote: 'Gợi ý khung bài ảnh dọc FOR YOU, Story Map ngắn và câu chuyện nghệ nhân dễ tự quay bằng điện thoại.',
          channel: 'VINALENS FOR YOU',
        },
      ],
      storyPagePreview: [
        {
          label: 'Vị trí xuất hiện 01',
          headline: 'Thẻ hồ sơ trong Danh bạ Doanh nghiệp & Tab tỉnh thành',
          body: 'Hiển thị sau khi hoàn tất đăng ký onboarding và được đội ngũ VINALENS kiểm duyệt tiêu chí bản địa.',
        },
      ],
      analyticsReport: [
        { label: 'Chi phí khởi tạo', value: '0đ', note: 'Miễn phí đánh giá câu chuyện sơ bộ' },
        { label: 'Thời gian bàn giao', value: '3 – 5 ngày', note: 'Gồm khung profile + 03 gợi ý hướng khai thác' },
        { label: 'Điều kiện hiển thị', value: 'Đạt tiêu chí', note: 'Ảnh rõ nét, thông tin minh bạch, gắn đúng tỉnh' },
      ],
      roadmapHighlights: [
        'Bước 1: Điền form Business Onboarding & gửi bộ ảnh giới thiệu sẵn có.',
        'Bước 2: Biên tập viên VINALENS rà soát điểm nhấn văn hoá và gợi ý 03 hướng kể chuyện.',
        'Bước 3: Mở hồ sơ hiển thị chuẩn để kiểm chứng mức độ quan tâm của khách B2C.',
      ],
    },
  },
  {
    code: '02',
    slug: 'local-starter',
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
    demo: {
      isIllustrativeDemo: true,
      headline: 'Minh hoạ Bàn giao Gói 02 · Local Starter (4,9 triệu)',
      subtitle:
        'Gồm kịch bản quay 01 video chính (45–60s), 02 short clips dọc, 10 ảnh biên tập HD và 01 Story Page mẫu trên VINALENS.',
      sampleProfile: {
        displayName: '[Ví dụ minh hoạ] Homestay & Bếp Núi Cao',
        sector: 'Homestay & Ẩm thực bản địa',
        province: 'Lào Cai · Trung du & miền núi Bắc Bộ',
        storyScore: 'Bộ Starter — 1 Video + 2 Clips + 10 Ảnh',
        summary:
          'Sản phẩm được thiết kế vừa đủ để doanh nghiệp dùng ngay trên trang VINALENS, fanpage, Booking/Agoda và Reels/TikTok trong 2 tuần triển khai.',
        contentAngle: [
          'Video chính 45–60s: Buổi sáng sương mù, bếp lửa và nụ cười chủ nhà bản địa',
          'Clip dọc 01: Quy trình nấu món đặc sản địa phương trong 25 giây',
          'Clip dọc 02: 3 góc check-in tự nhiên xung quanh khu lưu trú không đụng hàng',
        ],
      },
      videoDeliverables: [
        {
          timecode: '00:00 – 00:12',
          shotTitle: 'Hero Video (45–60s) · Mở màn bối cảnh',
          visualNote: 'Toàn cảnh flycam/góc rộng địa hình bản địa lúc bình minh + âm thanh thiên nhiên thật.',
          channel: 'Web / Story Page / Facebook',
        },
        {
          timecode: '00:12 – 00:38',
          shotTitle: 'Hero Video · Con người & trải nghiệm cốt lõi',
          visualNote: 'Cận cảnh bàn tay làm nghề/chuẩn bị món ăn và tương tác chân thật với du khách.',
          channel: 'Storytelling Frame',
        },
        {
          timecode: 'Clip 9:16 (#1 & #2)',
          shotTitle: '02 Short Clips dọc (15–30s)',
          visualNote: 'Cắt nhịp nhanh trong 2 giây đầu, chèn phụ đề song ngữ Việt–Anh để giữ chân người xem.',
          channel: 'Reels / TikTok / Shorts',
        },
      ],
      storyPagePreview: [
        {
          label: 'Story Page · Khối 01',
          headline: 'Hero Banner + 10 Ảnh biên tập theo mạch sáng – trưa – tối',
          body: 'Mỗi bức ảnh đi kèm chú thích ngắn về nguồn gốc nguyên liệu, kiến trúc bản địa và thời điểm trải nghiệm đẹp nhất trong ngày.',
        },
        {
          label: 'Story Page · Khối 02',
          headline: 'Nút điều hướng thẳng về Bảng giá dịch vụ & Đặt lịch',
          body: 'Gắn thẻ địa danh trên Bản đồ 34 tỉnh để người dùng bấm từ bài FOR YOU sang trang hồ sơ doanh nghiệp.',
        },
      ],
      analyticsReport: [
        { label: 'Video bàn giao', value: '01 + 02', note: '1 Video 45–60s ngang + 2 Short Clips dọc' },
        { label: 'Ảnh độ phân giải cao', value: '10 ảnh', note: 'Chuẩn màu điện ảnh, sẵn sàng in ấn & web' },
        { label: 'Ý tưởng kế tiếp', value: '05 briefs', note: 'Doanh nghiệp tự triển khai sau bàn giao' },
      ],
      roadmapHighlights: [
        'Ngày 1–2: Local Story Audit cơ bản & chốt shotlist quay tại điểm.',
        'Ngày 3: Sản xuất trọn vẹn 1 ngày tại cơ sở doanh nghiệp.',
        'Ngày 4–7: Dựng hậu kỳ, chỉnh màu, giao đủ file gốc + xuất bản Story Page trên VINALENS.',
      ],
    },
  },
  {
    code: '03',
    slug: 'local-story',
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
    demo: {
      isIllustrativeDemo: true,
      headline: 'Minh hoạ Bàn giao Gói 03 · Local Story (9,9 triệu)',
      subtitle:
        'Bức tranh trọn gói chủ lực gồm Story Map 4 trụ cột, Flagship Video 2–3 phút, 4 Short Clips, 20 ảnh, bài Storytelling, Content Roadmap 30 ngày và Báo cáo phân phối B2C.',
      sampleProfile: {
        displayName: '[Ví dụ minh hoạ] Khu Nghỉ Dưỡng & Làng Di Sản Ven Sông',
        sector: 'Resort & Trải nghiệm di sản',
        province: 'Đà Nẵng · Nam Trung Bộ & Tây Nguyên',
        storyScore: 'Gói Chủ Lực · Full-Funnel Storytelling',
        summary:
          'Không chỉ quay đẹp, mọi hình ảnh và bài viết trong gói đều được gắn thẻ vị trí, liên kết chéo giữa Bản đồ tỉnh thành, dòng FOR YOU và trang Hồ sơ Doanh nghiệp.',
        contentAngle: [
          'Trụ cột 01 · Đất & Kiến trúc: Vật liệu bản địa và lịch sử khu vực',
          'Trụ cột 02 · Người giữ nghề: Chân dung đầu bếp/nghệ nhân đồng hành cùng thương hiệu',
          'Trụ cột 03 · Nhịp sống bản địa: Trải nghiệm chợ sớm, chèo thuyền, làm gốm cùng khách',
          'Trụ cột 04 · Lý do chọn đặt dịch vụ: Phòng/tour nổi bật & lời chứng thực thật',
        ],
      },
      videoDeliverables: [
        {
          timecode: '00:00 – 02:45',
          shotTitle: '01 Flagship Video (2–3 phút)',
          visualNote: 'Phim thương hiệu có mạch dẫn phỏng vấn người sáng lập + B-roll 4K vùng miền + nhạc phối riêng.',
          channel: 'Hero Story Page / YouTube / Sale Kit',
        },
        {
          timecode: '04 Short Clips',
          shotTitle: '4 Video dọc chia đúng theo 4 Content Pillars',
          visualNote: 'Mỗi clip phục vụ 1 mục tiêu riêng: kéo reach tỉnh thành, giới thiệu tour, review trải nghiệm, chốt CTA.',
          channel: 'TikTok / Reels / Shorts',
        },
        {
          timecode: '20 Ảnh HD',
          shotTitle: 'Bộ 20 ảnh biên tập phân phối đa điểm chạm',
          visualNote: 'Đã xử lý tỷ lệ ngang (banner), dọc (Pinterest-style FOR YOU) và vuông (carousel social).',
          channel: 'FOR YOU / Atlas Map / Booking',
        },
      ],
      storyPagePreview: [
        {
          label: 'Storytelling Longform',
          headline: '01 Bài kể chuyện biên tập chuyên sâu gắn bản đồ địa danh',
          body: 'Kết hợp trích dẫn nhân vật, bản đồ điểm lân cận và cụm thẻ dịch vụ cho phép du khách lưu vào Bộ sưu tập hoặc nhắn hỏi trực tiếp.',
        },
        {
          label: 'Content Roadmap 30 ngày',
          headline: 'Lịch đăng bài từng ngày cho 4 tuần sau khi bàn giao',
          body: 'Chỉ rõ ngày nào đăng clip nào, chèn ảnh gì, gắn hashtag tỉnh/vùng nào và CTA điều hướng về đâu.',
        },
      ],
      analyticsReport: [
        { label: 'Lượt tiếp cận chiến dịch (mẫu)', value: '18.500+', note: 'Số liệu minh hoạ báo cáo phân phối 30 ngày' },
        { label: 'Lượt lưu ghim FOR YOU (mẫu)', value: '640+', note: 'Người xem B2C lưu ảnh vào danh sách đi du lịch' },
        { label: 'Lượt bấm xem dịch vụ (mẫu)', value: '4.2%', note: 'Tỷ lệ chuyển tiếp sang trang hồ sơ & bảng giá' },
      ],
      roadmapHighlights: [
        'Tuần 1: Local Value Audit, phỏng vấn từ xa & khoá Story Map + 04 Content Pillars.',
        'Tuần 2: Ekip bấm máy 2 ngày tại địa phương, thu đủ Flagship Video, 4 Clips & 20 Ảnh.',
        'Tuần 3–4: Xuất bản bài Storytelling + Story Page + phát hành theo Content Roadmap 30 ngày & gửi báo cáo.',
      ],
    },
  },
  {
    code: '04',
    slug: 'local-signature',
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
    demo: {
      isIllustrativeDemo: true,
      headline: 'Minh hoạ Bàn giao Gói 04 · Local Signature (Từ 19,9 triệu)',
      subtitle:
        'Dự án may đo cho Resort, DMC/Tour lớn hoặc Nhãn hàng văn hoá: gồm Nghiên cứu thực địa, Local Story Bank, Flagship Documentary, Landing Page riêng và Chiến lược 90 ngày.',
      sampleProfile: {
        displayName: '[Ví dụ minh hoạ] Tuyến Du Lịch Di Sản & Eco-Lodge Vùng Cao',
        sector: 'DMC / Chuỗi Nghỉ Dưỡng / Nhãn hàng OCOP',
        province: 'Ninh Bình & Đa điểm liên vùng',
        storyScore: 'Dự án May đo · Tài liệu & Story Bank',
        summary:
          'Được xây dựng như một triển lãm số thu nhỏ: kết hợp dữ liệu nghiên cứu văn hoá thực địa, phim tài liệu chiều sâu và Landing Page tối ưu cho cả khách Việt lẫn B2B quốc tế.',
        contentAngle: [
          'Dossier Văn hoá Thực địa: Bản ghi chép lịch sử, nhân vật, phong tục & lời thoại bản địa chuẩn xác',
          'Local Story Bank: Kho 30+ câu chuyện nhỏ gắn tag theo mùa lễ hội cả 4 quý trong năm',
          'Business Landing Page: Trang thuyết trình sản phẩm cao cấp dành riêng cho đối tác & khách đoàn',
        ],
      },
      videoDeliverables: [
        {
          timecode: '04:00 – 06:00',
          shotTitle: 'Flagship Documentary · Phim tài liệu thương hiệu',
          visualNote: 'Chất lượng điện ảnh, song ngữ Việt–Anh, thích hợp trình chiếu sự kiện B2B & chiến dịch lớn.',
          channel: 'Landing Page / Trade Show / Cinema',
        },
        {
          timecode: 'Hệ Đa Định Dạng',
          shotTitle: 'Series Short Clips + Kho Ảnh Thương Hiệu + Audio Soundscape',
          visualNote: 'Đóng gói có phân quyền bản quyền lưu trữ theo năm để đội ngũ marketing tái sử dụng ngay.',
          channel: 'Đa nền tảng Digital & Print',
        },
      ],
      storyPagePreview: [
        {
          label: 'Custom Business Landing Page',
          headline: 'Trang giới thiệu chuyển đổi riêng gắn với cụm bài FOR YOU',
          body: 'Tích hợp thư viện ảnh độ phân giải cao, bảng dịch vụ/tour nhiều hạng, bản đồ tuyến điểm và form nhận brief khách đoàn.',
        },
        {
          label: 'Content Strategy 90 ngày',
          headline: 'Lộ trình chiến dịch 3 tháng theo cột mốc ra mắt – tăng trưởng – giữ nhiệt',
          body: 'Đo lường KPI rõ ràng theo từng giai đoạn: nhận diện thương hiệu, lượt lưu bài và yêu cầu báo giá trực tiếp.',
        },
      ],
      analyticsReport: [
        { label: 'Thời hạn chiến lược', value: '90 ngày', note: 'Phủ 3 chặng: Ra mắt – Đẩy cao điểm – Duy trì' },
        { label: 'Kho Local Story Bank', value: '30+ mục', note: 'Sẵn tư liệu ảnh, video, quote cho cả năm' },
        { label: 'Triển khai theo KPI', value: 'May đo 1:1', note: 'Cam kết đầu ra theo brief của ban lãnh đạo' },
      ],
      roadmapHighlights: [
        'Giai đoạn 1: Khảo sát thực địa & phỏng vấn chuyên gia/nghệ nhân địa phương.',
        'Giai đoạn 2: Sản xuất phim tài liệu chủ lực & hệ tư liệu Local Story Bank.',
        'Giai đoạn 3: Dựng Business Landing Page + kích hoạt chiến dịch 90 ngày gắn KPI.',
      ],
    },
  },
  {
    code: '05',
    slug: 'local-growth',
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
    demo: {
      isIllustrativeDemo: true,
      headline: 'Minh hoạ Bàn giao Gói 05 · Local Growth (1,9 – 2,9 triệu/tháng)',
      subtitle:
        'Giúp doanh nghiệp đã có sẵn kho ảnh/video duy trì tần suất xuất hiện đều đặn mỗi tháng theo mùa du lịch và lịch lễ hội 6 vùng — không tốn chi phí bấm máy mới.',
      sampleProfile: {
        displayName: '[Ví dụ minh hoạ] Đối Tác Sau Production · Vận Hành Tháng',
        sector: 'Duy trì tăng trưởng nội dung B2B',
        province: 'Áp dụng toàn quốc (34 tỉnh / 6 vùng)',
        storyScore: 'Retainer Hằng Tháng · Tối ưu Kho Tư Liệu',
        summary:
          'Mỗi đầu tháng, đội ngũ VINALENS đối chiếu lịch lễ hội/thời tiết đẹp từng vùng để dựng lại hook mới từ footage gốc, làm mới bảng giá ưu đãi trên Profile và gửi báo cáo cuối tháng.',
        contentAngle: [
          'Nhịp mùa vụ: Tái biên tập clip theo mùa lúa chín, mùa lễ hội hoặc kỳ nghỉ lễ',
          'Nhịp ưu đãi: Làm mới mục Dịch vụ & Bảng giá trên trang Profile Doanh nghiệp',
          'Nhịp vận hành nội bộ: Gửi brief ngắn để nhân sự tại điểm quay thêm B-roll bằng điện thoại',
        ],
      },
      videoDeliverables: [
        {
          timecode: '02 – 04 Clips/tháng',
          shotTitle: 'Dựng mới hook & nhịp dựng từ kho footage gốc',
          visualNote: 'Thay nhạc xu hướng phù hợp, viết lại câu mở đầu 3 giây theo bối cảnh tháng hiện tại.',
          channel: 'FOR YOU / Reels / TikTok',
        },
        {
          timecode: 'Gợi ý tự quay',
          shotTitle: 'Phiếu hướng dẫn quay thêm 5–10s bằng smartphone',
          visualNote: 'Giúp doanh nghiệp bổ sung cảnh hậu trường chân thật mà không cần thuê ekip lớn.',
          channel: 'Đội ngũ tại điểm tự thực hiện',
        },
      ],
      storyPagePreview: [
        {
          label: 'Cập nhật Profile Định kỳ',
          headline: 'Làm mới banner mùa mới, bảng giá theo quý & bài ghim nổi bật',
          body: 'Đảm bảo du khách truy cập trang doanh nghiệp luôn thấy thông tin chính xác và hình ảnh hợp thời điểm.',
        },
      ],
      analyticsReport: [
        { label: 'Short Clips tái dựng', value: '2 – 4 clip/tháng', note: 'Từ kho tư liệu sẵn có, không quay mới' },
        { label: 'Đồng bộ lịch lễ hội', value: '6 vùng / tháng', note: 'Khớp cao điểm du lịch địa phương' },
        { label: 'Báo cáo ROI định kỳ', value: 'Hàng tháng', note: 'Thống kê lượt xem, lưu ghim và click CTA' },
      ],
      roadmapHighlights: [
        'Ngày 01 hàng tháng: Gửi Content Roadmap tháng mới khớp mùa du lịch & lễ hội địa phương.',
        'Ngày 05–20: Giao 02–04 Short Clips tái dựng + cập nhật Business Profile trên VINALENS.',
        'Ngày 28: Tổng hợp báo cáo hiệu quả và đề xuất điều chỉnh trọng tâm cho tháng kế tiếp.',
      ],
    },
  },
];

export function findB2BPackage(param: string): B2BPackage | undefined {
  const normalized = decodeURIComponent(param || '').trim().toLowerCase();
  return B2B_PACKAGES.find(
    (pkg) => pkg.slug.toLowerCase() === normalized || pkg.code.toLowerCase() === normalized,
  );
}
