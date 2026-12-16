export interface BrandMediaAsset {
  url: string;
  caption: string;
}

export interface EnterpriseBrand {
  slug: string;
  name: string;
  sector: 'Resort & Lưu trú' | 'Làng nghề & Thủ công' | 'Tour & Trải nghiệm' | 'Văn hóa & Đặc sản';
  province: string;
  region: string;
  tagline: string;
  story: string;
  packageTier: string;
  websiteLabel: string;
  websiteUrl: string;
  coverImage: string;
  mediaAssets: BrandMediaAsset[];
  isSample?: boolean;
}

export const ENTERPRISE_BRANDS: EnterpriseBrand[] = [
  {
    slug: 'gom-do-mang-thit',
    name: 'Di sản Lò Gạch Măng Thít',
    sector: 'Làng nghề & Thủ công',
    province: 'Vĩnh Long',
    region: 'Đồng bằng sông Cửu Long',
    tagline: 'Bảo tồn nghề gốm đỏ trăm năm bên dòng Cổ Chiên qua lăng kính thương hiệu bản địa.',
    story:
      'Mỗi lò gạch vươn mình bên sông mang một câu chuyện về đất sét, lửa hồng và đôi tay nghệ nhân miền Tây. Bộ ảnh truyền thông này giúp điểm đến giữ trọn bản sắc thủ công trước du khách tìm kiếm trải nghiệm thật.',
    packageTier: '03 / CORE PRODUCT — Local Story',
    websiteLabel: 'Đặt lịch tham quan làng nghề',
    websiteUrl: '/b2b#brief-form',
    coverImage: '/images/provinces/vinh-long-02.jpg',
    isSample: true,
    mediaAssets: [
      { url: '/images/provinces/vinh-long-02.jpg', caption: 'Cụm lò gạch đỏ truyền thống soi bóng dòng sông Cổ Chiên' },
      { url: '/images/provinces/vinh-long-04.jpg', caption: 'Góc nhìn toàn cảnh bến thuyền & mái lò thủ công' },
      { url: '/images/provinces/vinh-long-01.jpg', caption: 'Không gian miệt vườn sông nước bao quanh vùng gốm' },
      { url: '/images/provinces/vinh-long-03.jpg', caption: 'Nhịp sống thương hồ gắn với vận chuyển sản vật địa phương' },
    ],
  },
  {
    slug: 'pu-luong-eco-valley',
    name: 'Pù Luông Valley Retreat',
    sector: 'Resort & Lưu trú',
    province: 'Thanh Hóa',
    region: 'Bắc Trung Bộ',
    tagline: 'Nghỉ dưỡng sinh thái giữa thung lũng bản làng và ruộng bậc thang Pù Luông.',
    story:
      'Thay vì quảng cáo phòng đơn thuần, bộ tư liệu tập trung vào sương sớm, cọn nước tre, nếp nhà sàn của người Thái và hành trình bước ra thiên nhiên nguyên bản.',
    packageTier: '04 / CUSTOM PROJECT — Local Signature',
    websiteLabel: 'Xem gói truyền thông điểm đến',
    websiteUrl: '/b2b#brief-form',
    coverImage: '/images/provinces/thanh-hoa-02.jpg',
    isSample: true,
    mediaAssets: [
      { url: '/images/provinces/thanh-hoa-02.jpg', caption: 'Thung lũng bản làng bình yên nhìn từ sườn núi Pù Luông' },
      { url: '/images/provinces/thanh-hoa-04.jpg', caption: 'Trải nghiệm trekking xuyên suối & nhà sàn truyền thống' },
      { url: '/images/provinces/thanh-hoa-01.jpg', caption: 'Khung cảnh di sản đá vôi & cảnh quan Thanh Hóa' },
      { url: '/images/provinces/thanh-hoa-03.jpg', caption: 'Sắc xanh núi rừng bản địa mùa nước đổ' },
    ],
  },
  {
    slug: 'hoi-an-heritage-atelier',
    name: 'Hội An Heritage Atelier',
    sector: 'Văn hóa & Đặc sản',
    province: 'Đà Nẵng',
    region: 'Duyên hải Nam Trung Bộ và Tây Nguyên',
    tagline: 'Không gian văn hoá phố cổ, đèn lồng thủ công & câu chuyện nghệ nhân xứ Quảng.',
    story:
      'Khai thác ánh sáng tự nhiên trên những bức tường vàng trăm tuổi để tôn vinh sản phẩm thủ công mỹ nghệ, trà đạo và trải nghiệm văn hoá dành riêng cho nhóm khách lưu trú cao cấp.',
    packageTier: '03 / CORE PRODUCT — Local Story',
    websiteLabel: 'Kết nối hợp tác thương hiệu',
    websiteUrl: '/b2b#brief-form',
    coverImage: '/images/provinces/da-nang-01.jpg',
    isSample: true,
    mediaAssets: [
      { url: '/images/provinces/da-nang-01.jpg', caption: 'Góc phố tường vàng cổ kính rực nắng Hội An' },
      { url: '/images/provinces/da-nang-04.jpg', caption: 'Đèn lồng & kiến trúc di sản phục vụ chiến dịch thương hiệu' },
      { url: '/images/provinces/da-nang-02.jpg', caption: 'Nhịp sống du lịch văn hoá ven sông Hoài' },
      { url: '/images/provinces/da-nang-03.jpg', caption: 'Kết nối cung đường di sản miền Trung' },
    ],
  },
  {
    slug: 'trang-an-river-expedition',
    name: 'Tràng An River Journey',
    sector: 'Tour & Trải nghiệm',
    province: 'Ninh Bình',
    region: 'Đồng bằng sông Hồng',
    tagline: 'Hành trình thuyền nan xuyên thuỷ động & bảo tồn cảnh quan di sản Tràng An.',
    story:
      'Định vị dòng tour trải nghiệm chậm tôn trọng thiên nhiên và văn hoá cố đô, giúp các đơn vị lữ hành kể lại hành trình một cách tinh tế, chuẩn quốc tế.',
    packageTier: '02 / ENTRY PRODUCT — Local Starter',
    websiteLabel: 'Gửi Brief thiết kế bộ ảnh tour',
    websiteUrl: '/b2b#brief-form',
    coverImage: '/images/provinces/ninh-binh-03.jpg',
    isSample: true,
    mediaAssets: [
      { url: '/images/provinces/ninh-binh-03.jpg', caption: 'Thuyền nan xuôi dòng nước ngọc danh thắng Tràng An' },
      { url: '/images/provinces/ninh-binh-01.jpg', caption: 'Đầm Vân Long tĩnh lặng giữa dãy núi đá vôi' },
      { url: '/images/provinces/ninh-binh-02.jpg', caption: 'Toàn cảnh Tam Cốc từ đỉnh Hang Múa lúc bình minh' },
      { url: '/images/provinces/ninh-binh-05.jpg', caption: 'Khung hình editorial dưới vách núi di sản' },
    ],
  },
];
