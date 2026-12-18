// app/data/ninhBinhSpots.ts
export interface NinhBinhPhoto {
  url: string;
  caption: string;
  credit: string;
  sourceUrl?: string;
}

export interface NinhBinhHeritageSpot {
  id: string;
  name: string;
  eyebrow: string;
  lon: number;
  lat: number;
  description: string;
  bestTime: string;
  highlights: string[];
  photos: NinhBinhPhoto[];
}

const wikiCreditUrl = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;

export const NINH_BINH_HERITAGE_SPOTS_EN: Record<
  string,
  { name: string; eyebrow: string; description: string; bestTime: string; highlights: string[]; captions: string[] }
> = {
  'trang-an-hang-mua': {
    name: 'Trang An – Mua Cave',
    eyebrow: 'UNESCO DUAL WORLD HERITAGE',
    description:
      'Glide by traditional sampan through flooded limestone caves and climb 486 stone steps to Ngoa Long Peak for panoramic valley views.',
    bestTime: 'February – June (Trang An Festival & golden harvest)',
    highlights: ['3 sampan cave routes', 'Ngoa Long Peak – Mua Cave', 'Trinh Temple & Khong Palace'],
    captions: [
      'Traditional sampans gliding across emerald waters between Trang An karst cliffs',
      'Aerial panorama of the Trang An limestone mountain complex',
      'Winding river valley viewed from the summit of Mua Cave',
    ],
  },
  'tam-coc-bich-dong': {
    name: 'Tam Coc – Bich Dong',
    eyebrow: 'HA LONG BAY ON LAND',
    description:
      'Row along the Ngo Dong River through three natural caves flanked by golden rice paddies and visit ancient Bich Dong Pagoda.',
    bestTime: 'Late May – Early June (Golden rice harvest season)',
    highlights: ['Ngo Dong River boat ride', 'Ancient Bich Dong Pagoda', 'Van Lam embroidery village'],
    captions: [
      'Ngo Dong River winding between Tam Coc limestone peaks',
      'Golden harvest season in Tam Coc seen from the cliffside',
      'Rowboats docked along the Ngo Dong River at dawn',
    ],
  },
  'chua-bai-dinh': {
    name: 'Bai Dinh Pagoda',
    eyebrow: 'SOUTHEAST ASIA SPIRITUAL COMPLEX',
    description:
      'Monumental hillside temple complex featuring a 500-Arhat stone corridor, a 13-story stupa, and a thousand-year-old cave pagoda.',
    bestTime: 'Lunar January – March (Spring pilgrimage season)',
    highlights: ['500-Arhat stone corridor', '13-story Xa Loi Stupa', 'Ancient mountain cave pagoda'],
    captions: [
      'Traditional curved-roof temple architecture inside Bai Dinh complex',
      'Tam The Hall and grand courtyard of Bai Dinh Pagoda',
      'Serene morning mist across the Ninh Binh heritage highlands',
    ],
  },
  'co-do-hoa-lu': {
    name: 'Hoa Lu Ancient Capital',
    eyebrow: '10TH-CENTURY IMPERIAL CAPITAL',
    description:
      'Historic Truong Yen valley shielded by natural stone citadels, preserving the temples of King Dinh Tien Hoang and King Le Dai Hanh.',
    bestTime: '3rd Lunar Month (Traditional Hoa Lu Festival)',
    highlights: ['King Dinh & King Le Temples', 'Historic Ma Yen Mountain', 'Ancient Nhat Tru Pagoda'],
    captions: [
      'Three-arched stone gate at King Dinh Tien Hoang Temple in Hoa Lu',
      'Shaded temple courtyard framed by centuries-old trees in Hoa Lu',
      'Natural limestone ramparts surrounding the former royal capital',
    ],
  },
  'dam-van-long': {
    name: 'Van Long Wetland Reserve',
    eyebrow: 'LARGEST NORTHERN WETLAND RESERVE',
    description:
      'Mirror-still karst lagoon in the Red River Delta, sanctuary for migratory birds and the critically endangered Delacour’s langur.',
    bestTime: 'November – April (Migratory bird season & calm sunsets)',
    highlights: ['Mirror reflections of Meo Cao Cliff', 'Delacour’s langur sanctuary', 'Tranquil bamboo boat rides'],
    captions: [
      'Mirror-still water reflecting limestone peaks at Van Long Reserve',
      'Golden sunset over the tranquil Van Long wetlands',
      'Signature flooded karst ecosystem of Gia Vien district',
    ],
  },
  'cuc-phuong': {
    name: 'Cuc Phuong National Park',
    eyebrow: 'VIETNAM’S FIRST NATIONAL PARK',
    description:
      'Ancient primary rainforest home to thousand-year-old trees, prehistoric caves, and clouds of white forest butterflies each spring.',
    bestTime: 'April – May (Cuc Phuong butterfly season)',
    highlights: ['1,000-year-old Cho Chi tree', 'Endangered Primate Rescue Center', 'Prehistoric Ancient Man Cave'],
    captions: [
      'Lush primary rainforest canopy inside Cuc Phuong National Park',
      'Shaded trekking trail beneath old-growth trees in Nho Quan',
      'Crisp mountain air across Ninh Binh’s western forest reserve',
    ],
  },
  'nha-tho-da-phat-diem': {
    name: 'Phat Diem Stone Cathedral',
    eyebrow: 'EAST–WEST STONE ARCHITECTURE',
    description:
      'Late-19th-century cathedral complex crafted from bluestone and ironwood, blending Vietnamese curved temple roofs with Gothic vaults.',
    bestTime: 'Year-round, especially December festive season',
    highlights: ['Monolithic stone Bell Pavilion', 'Grand Cathedral ironwood pillars', 'Stone Heart Chapel'],
    captions: [
      'Phat Diem Bell Pavilion and stone cathedral reflected in the front lake',
      'Intricate bluestone reliefs carved by Kim Son artisans',
      'Architectural heritage landmark of coastal Ninh Binh',
    ],
  },
};

export function getLocalizedNinhBinhSpots(_locale?: string): NinhBinhHeritageSpot[] {
  return NINH_BINH_HERITAGE_SPOTS;
}

export const NINH_BINH_HERITAGE_SPOTS: NinhBinhHeritageSpot[] = [
  {
    id: 'trang-an-hang-mua',
    name: 'Tràng An – Hang Múa',
    eyebrow: 'DI SẢN KÉP THẾ GIỚI UNESCO',
    lon: 105.905,
    lat: 20.25,
    description: 'Ngồi đò nan xuyên qua hệ thống hang động ngập nước kỳ vĩ và leo 486 bậc đá ngắm toàn cảnh từ đỉnh Ngọa Long.',
    bestTime: 'Tháng 2 – Tháng 6 (Lễ hội Tràng An & mùa lúa chín)',
    highlights: ['3 tuyến đò xuyên hang đá vôi', 'Đỉnh Ngọa Long – Hang Múa', 'Đền Trình & Phủ Khống'],
    photos: [
      {
        url: '/images/atlas/ninh-binh-01.jpg',
        caption: 'Đò nan lướt trên dòng nước trong xanh giữa vách núi đá vôi Tràng An',
        credit: 'VINALENS Curated Atlas',
      },
      {
        url: '/images/ninh-binh-heritage/trang-an-limestone-peaks.jpg',
        caption: 'Quần thể núi đá vôi Tràng An nhìn từ trên cao',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Vietnam, Ninh Binh, Trang An Limestone Peaks.jpg'),
      },
      {
        url: '/images/atlas/ninh-binh-04.jpg',
        caption: 'Toàn cảnh thung lũng và dòng sông uốn lượn nhìn từ đỉnh Hang Múa',
        credit: 'VINALENS Curated Atlas',
      },
    ],
  },
  {
    id: 'tam-coc-bich-dong',
    name: 'Tam Cốc – Bích Động',
    eyebrow: 'VỊNH HẠ LONG TRÊN CẠN',
    lon: 105.935,
    lat: 20.215,
    description: 'Xuôi dòng sông Ngô Đồng qua Hang Cả, Hang Hai, Hang Ba giữa hai triền lúa vàng rực và ghé thăm Nam thiên đệ nhị động.',
    bestTime: 'Cuối tháng 5 – đầu tháng 6 (Mùa lúa chín vàng rực)',
    highlights: ['Chèo đò sông Ngô Đồng', 'Chùa Bích Động cổ kính', 'Làng thêu ren Văn Lâm'],
    photos: [
      {
        url: '/images/atlas/ninh-binh-02.jpg',
        caption: 'Sông Ngô Đồng uốn lượn giữa những dãy núi đá vôi Tam Cốc',
        credit: 'VINALENS Curated Atlas',
      },
      {
        url: '/images/ninh-binh-heritage/tam-coc-mua-vang.jpg',
        caption: 'Mùa vàng Tam Cốc nhìn từ sườn núi đá',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Tam Coc, Ninh Binh ,Vietnam.jpg'),
      },
      {
        url: '/images/ninh-binh-heritage/tam-coc-ben-thuyen.jpg',
        caption: 'Thuyền nan cập bến sông Ngô Đồng sáng sớm',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Tam Coc.jpg'),
      },
    ],
  },
  {
    id: 'chua-bai-dinh',
    name: 'Chùa Bái Đính',
    eyebrow: 'QUẦN THỂ TÂM LINH LỚN NHẤT ĐÔNG NAM Á',
    lon: 105.86,
    lat: 20.27,
    description: 'Quần thể chùa đồ sộ nằm trên sườn núi Đính với hành lang 500 vị La Hán, Bảo tháp 13 tầng và ngôi chùa cổ nghìn năm.',
    bestTime: 'Tháng 1 – Tháng 3 âm lịch (Mùa lễ hội du xuân)',
    highlights: ['Hành lang La Hán bằng đá xanh', 'Bảo tháp Xá Lợi 13 tầng', 'Chùa Bái Đính cổ trên đỉnh núi'],
    photos: [
      {
        url: '/images/ninh-binh-heritage/chua-bai-dinh-mai-cong.jpg',
        caption: 'Kiến trúc mái cong truyền thống trong quần thể Bái Đính',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Part of BaiDinh Pagoda - panoramio.jpg'),
      },
      {
        url: '/images/ninh-binh-heritage/chua-bai-dinh-dien-tam-the.jpg',
        caption: 'Toàn cảnh điện Tam Thế và sân chùa Bái Đính',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Chua Bai Dinh X8.JPG'),
      },
      {
        url: '/images/atlas/ninh-binh-03.jpg',
        caption: 'Không gian tĩnh lặng vùng di sản Ninh Bình lúc bình minh',
        credit: 'VINALENS Curated Atlas',
      },
    ],
  },
  {
    id: 'co-do-hoa-lu',
    name: 'Cố đô Hoa Lư',
    eyebrow: 'KINH ĐÔ ĐẦU TIÊN THỜI ĐINH – TIỀN LÊ',
    lon: 105.9,
    lat: 20.285,
    description: 'Thung lũng Trường Yên lịch sử bao bọc bởi thành đá tự nhiên, lưu giữ Đền Vua Đinh Tiên Hoàng và Đền Vua Lê Đại Hành.',
    bestTime: 'Tháng 3 âm lịch (Lễ hội Hoa Lư truyền thống)',
    highlights: ['Đền Vua Đinh & Đền Vua Lê', 'Núi Mã Yên lịch sử', 'Chùa Nhất Trụ cổ'],
    photos: [
      {
        url: '/images/ninh-binh-heritage/co-do-hoa-lu-cong-tam-quan.jpg',
        caption: 'Cổng tam quan Đền Vua Đinh Tiên Hoàng tại Cố đô Hoa Lư',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Temple commémoratif au roi Dinh Tien Hoang (Hoa Lu).jpg'),
      },
      {
        url: '/images/ninh-binh-heritage/co-do-hoa-lu-san-den.jpg',
        caption: 'Không gian sân đền rợp bóng cây cổ thụ tại Hoa Lư',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Hoa Lu (2).jpg'),
      },
      {
        url: '/images/atlas/ninh-binh-01.jpg',
        caption: 'Thành đá tự nhiên bao bọc kinh đô Hoa Lư xưa',
        credit: 'VINALENS Curated Atlas',
      },
    ],
  },
  {
    id: 'dam-van-long',
    name: 'Đầm Vân Long',
    eyebrow: 'KHU BẢO TỒN ĐẤT NGẬP NƯỚC',
    lon: 105.85,
    lat: 20.37,
    description: 'Khu bảo tồn thiên nhiên đất ngập nước lớn nhất đồng bằng Bắc Bộ, mặt hồ phẳng lặng như gương và là nhà của loài voọc mông trắng.',
    bestTime: 'Tháng 11 – Tháng 4 (Mùa chim di cư & hoàng hôn êm ả)',
    highlights: ['Soi bóng núi Mèo Cào', 'Bảo tồn voọc mông trắng quý hiếm', 'Chèo thuyền nan tĩnh lặng'],
    photos: [
      {
        url: '/images/ninh-binh-heritage/dam-van-long-soi-bong.jpg',
        caption: 'Mặt nước phẳng lặng soi bóng núi đá vôi tại Đầm Vân Long',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Van Long Nature Reserve.jpg'),
      },
      {
        url: '/images/ninh-binh-heritage/dam-van-long-hoang-hon.jpg',
        caption: 'Hoàng hôn vàng trên đầm ngập nước Vân Long',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Van long NB.jpg'),
      },
      {
        url: '/images/atlas/ninh-binh-02.jpg',
        caption: 'Hệ sinh thái núi đá vôi ngập nước đặc trưng Gia Viễn',
        credit: 'VINALENS Curated Atlas',
      },
    ],
  },
  {
    id: 'cuc-phuong',
    name: 'Vườn quốc gia Cúc Phương',
    eyebrow: 'VƯỜN QUỐC GIA ĐẦU TIÊN VIỆT NAM',
    lon: 105.66,
    lat: 20.32,
    description: 'Khu rừng mưa nhiệt đới nguyên sinh lâu đời với cây Chò Chỉ nghìn năm, động Người Xưa và mùa bướm trắng rợp trời tháng 4–5.',
    bestTime: 'Tháng 4 – Tháng 5 (Mùa bướm rừng Cúc Phương)',
    highlights: ['Cây Chò Chỉ nghìn năm tuổi', 'Trung tâm Cứu hộ Linh trưởng', 'Động Người Xưa tiền sử'],
    photos: [
      {
        url: '/images/ninh-binh-heritage/cuc-phuong-rung-nguyen-sinh.jpg',
        caption: 'Thảm thực vật rừng nguyên sinh xanh thẳm tại Cúc Phương',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Forest in Cuc Phuong National Park (15706323528).jpg'),
      },
      {
        url: '/images/ninh-binh-heritage/cuc-phuong-loi-mon.jpg',
        caption: 'Lối mòn xuyên tán rừng cổ thụ Nho Quan',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Parque Nacional de Cuc Phuong (5182009321).jpg'),
      },
      {
        url: '/images/atlas/ninh-binh-03.jpg',
        caption: 'Không khí trong lành miền rừng núi Ninh Bình',
        credit: 'VINALENS Curated Atlas',
      },
    ],
  },
  {
    id: 'nha-tho-da-phat-diem',
    name: 'Nhà thờ đá Phát Diệm',
    eyebrow: 'KIẾN TRÚC ĐÁ GIAO THOA ĐÔNG – TÂY',
    lon: 106.1,
    lat: 20.1,
    description: 'Quần thể thánh đường xây dựng bằng đá xanh và gỗ lim cuối thế kỷ 19, kết hợp tinh tế mái đình Việt với kiến trúc Gothic phương Tây.',
    bestTime: 'Quanh năm, đặc biệt dịp Giáng sinh tháng 12',
    highlights: ['Phương Đình bằng đá nguyên khối', 'Nhà thờ Lớn cột gỗ lim khổng lồ', 'Nhà nguyện Trái Tim Đá'],
    photos: [
      {
        url: '/images/ninh-binh-heritage/nha-tho-da-phat-diem-phuong-dinh.jpg',
        caption: 'Phương Đình và thánh đường đá Phát Diệm soi bóng hồ nước',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Phat Diem Stone Cathedral.jpg'),
      },
      {
        url: '/images/ninh-binh-heritage/nha-tho-da-phat-diem-cham-khac.jpg',
        caption: 'Chi tiết chạm khắc đá tinh xảo tại Kim Sơn',
        credit: 'Wikimedia Commons',
        sourceUrl: wikiCreditUrl('Nhà thờ Phát Diệm, Ninh Bình.JPG'),
      },
      {
        url: '/images/atlas/ninh-binh-04.jpg',
        caption: 'Vẻ đẹp di sản kiến trúc vùng đồng bằng ven biển Ninh Bình',
        credit: 'VINALENS Curated Atlas',
      },
    ],
  },
];
