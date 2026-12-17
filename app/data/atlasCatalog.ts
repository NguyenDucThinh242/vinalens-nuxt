import { VIETNAM_REGIONS, type ProvinceInfo, type RegionInfo } from '~/data/vietnamRegions';
import { ATLAS_CURATED_GALLERY } from '~/data/atlasGallery';

export interface AtlasPhotoItem {
  id?: number;
  slug?: string;
  sku?: string;
  url: string;
  landmark: string;
  note: string;
  author?: string;
  categoryLabel?: string;
}

export type AtlasThemeKey = 'all' | 'di-san' | 'lang-nghe' | 'van-hoa' | 'am-thuc' | 'thien-nhien' | 'le-hoi';

export const ATLAS_THEMES: Array<{ key: AtlasThemeKey; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'di-san', label: 'Di sản' },
  { key: 'lang-nghe', label: 'Làng nghề' },
  { key: 'van-hoa', label: 'Văn hóa' },
  { key: 'am-thuc', label: 'Ẩm thực' },
  { key: 'thien-nhien', label: 'Thiên nhiên' },
  { key: 'le-hoi', label: 'Lễ hội' },
];

export interface AtlasTimelineMilestone {
  year: string;
  event: string;
}

export interface AtlasProvinceMeta {
  svgX: number;
  svgY: number;
  geoCoords: string;
  themes: Exclude<AtlasThemeKey, 'all'>[];
  identitySlogan: string;
  culturalMeaning: string;
  livingCulture: string;
  heritageCraft: string;
  localTaste: string;
  timeline: AtlasTimelineMilestone[];
}

export const ATLAS_COORDS: Record<string, { x: number; y: number; geo: string }> = {
  'tuyen-quang': { x: 162.6, y: 63.1, geo: '22.82°N, 104.98°E' },
  'cao-bang': { x: 221.2, y: 46.8, geo: '22.67°N, 106.26°E' },
  'lai-chau': { x: 64.5, y: 74.3, geo: '22.39°N, 103.46°E' },
  'lao-cai': { x: 127.4, y: 83.5, geo: '22.34°N, 103.84°E' },
  'thai-nguyen': { x: 209.9, y: 86.4, geo: '21.59°N, 105.84°E' },
  'dien-bien': { x: 49.3, y: 104.1, geo: '21.39°N, 103.02°E' },
  'lang-son': { x: 258.0, y: 94.3, geo: '21.85°N, 106.76°E' },
  'son-la': { x: 116.9, y: 127.5, geo: '21.33°N, 103.91°E' },
  'phu-tho': { x: 182.4, y: 143.9, geo: '21.32°N, 105.40°E' },
  'ha-noi': { x: 199.8, y: 146.1, geo: '21.03°N, 105.84°E' },
  'hai-phong': { x: 246.4, y: 149.4, geo: '20.84°N, 106.68°E' },
  'bac-ninh': { x: 243.2, y: 127.9, geo: '21.19°N, 106.07°E' },
  'quang-ninh': { x: 286.2, y: 131.2, geo: '20.95°N, 107.07°E' },
  'hung-yen': { x: 233.4, y: 165.8, geo: '20.65°N, 106.05°E' },
  'ninh-binh': { x: 222.2, y: 182.9, geo: '20.25°N, 105.97°E' },
  'thanh-hoa': { x: 176.6, y: 202.1, geo: '19.81°N, 105.78°E' },
  'nghe-an': { x: 155.8, y: 241.7, geo: '18.67°N, 105.68°E' },
  'ha-tinh': { x: 208.1, y: 294.5, geo: '18.34°N, 105.90°E' },
  'quang-tri': { x: 245.6, y: 358.6, geo: '17.47°N, 106.62°E' },
  'hue': { x: 305.4, y: 405.1, geo: '16.46°N, 107.59°E' },
  'da-nang': { x: 325.3, y: 449.4, geo: '16.05°N, 108.20°E' },
  'quang-ngai': { x: 338.0, y: 500.9, geo: '15.12°N, 108.80°E' },
  'gia-lai': { x: 346.9, y: 547.0, geo: '13.98°N, 108.00°E' },
  'dak-lak': { x: 352.1, y: 598.8, geo: '12.67°N, 108.04°E' },
  'khanh-hoa': { x: 381.1, y: 646.2, geo: '12.24°N, 109.19°E' },
  'lam-dong': { x: 328.9, y: 668.5, geo: '11.94°N, 108.46°E' },
  'tp-ho-chi-minh': { x: 269.9, y: 712.2, geo: '10.78°N, 106.70°E' },
  'dong-nai': { x: 272.4, y: 682.6, geo: '10.95°N, 107.18°E' },
  'tay-ninh': { x: 225.2, y: 702.4, geo: '11.31°N, 106.10°E' },
  'vinh-long': { x: 231.2, y: 767.2, geo: '10.25°N, 105.97°E' },
  'dong-thap': { x: 218.7, y: 732.4, geo: '10.46°N, 105.63°E' },
  'can-tho': { x: 205.6, y: 775.6, geo: '10.04°N, 105.79°E' },
  'ca-mau': { x: 179.9, y: 814.2, geo: '9.18°N, 105.15°E' },
  'an-giang': { x: 164.8, y: 753.3, geo: '10.38°N, 105.44°E' },
};

const RICH_PROVINCES: Record<string, Partial<AtlasProvinceMeta>> = {
  'ha-noi': {
    themes: ['di-san', 'lang-nghe', 'van-hoa', 'am-thuc'],
    identitySlogan: 'Nghìn năm văn hiến & Thành phố Sáng tạo UNESCO',
    culturalMeaning: 'Hội tụ Hoàng thành Thăng Long, Văn Miếu – Quốc Tử Giám cùng hệ thống làng nghề trăm năm Bát Tràng, Vạn Phúc, Quất Động.',
    livingCulture: 'Nhịp sống 36 phố phường, trà đá vỉa hè, ca trù và không gian sáng tạo đương đại giao hoà bên di sản.',
    heritageCraft: 'Gốm men rạn Bát Tràng, lụa tơ tằm Vạn Phúc, nón Chuông và chạm khắc sơn mài truyền thống.',
    localTaste: 'Phở bò, bún chả, chả cá Lã Vọng, cốm làng Vòng và cà phê trứng phố cổ.',
    timeline: [
      { year: '1010', event: 'Vua Lý Công Uẩn dời đô về Thăng Long' },
      { year: '2010', event: 'Hoàng thành Thăng Long được UNESCO vinh danh Di sản Thế giới' },
      { year: '2019', event: 'Gia nhập Mạng lưới Thành phố Sáng tạo UNESCO lĩnh vực Thiết kế' },
    ],
  },
  'da-nang': {
    themes: ['di-san', 'lang-nghe', 'van-hoa', 'am-thuc', 'thien-nhien', 'le-hoi'],
    identitySlogan: 'The Coastal Heritage City · Miền Trung Việt Nam',
    culturalMeaning: 'Giao điểm hoàn hảo giữa đô thị biển năng động, bán đảo Sơn Trà, Phố cổ Hội An và Thánh địa Mỹ Sơn cùng chủ quyền Hoàng Sa.',
    livingCulture: 'Đời sống ngư dân miền biển, không gian nghệ thuật ven sông Hoài và lễ hội pháo hoa quốc tế.',
    heritageCraft: 'Đá mỹ nghệ Non Nước, gốm Thanh Hà, đèn lồng Hội An và mộc Kim Bồng.',
    localTaste: 'Mì Quảng, bánh tráng cuốn thịt heo, cao lầu Hội An và hải sản tươi sống.',
    timeline: [
      { year: '1999', event: 'Phố cổ Hội An & Thánh địa Mỹ Sơn ghi danh Di sản Thế giới' },
      { year: '2008', event: 'Khởi đầu Lễ hội Pháo hoa Quốc tế Đà Nẵng (DIFF)' },
      { year: '2025', event: 'Mở rộng không gian phát triển kết nối Đà Nẵng – Quảng Nam – Hoàng Sa' },
    ],
  },
  'hue': {
    themes: ['di-san', 'lang-nghe', 'van-hoa', 'am-thuc', 'le-hoi'],
    identitySlogan: 'Kinh đô Di sản & Nghệ thuật Cung đình bên Sông Hương',
    culturalMeaning: 'Cố đô lưu giữ trọn vẹn Quần thể Di tích Cố đô Huế, Nhã nhạc Cung đình và hệ thống lăng tẩm triều Nguyễn.',
    livingCulture: 'Nhịp sống trầm mặc bên dòng Hương, áo dài truyền thống, ca Huế và không gian thiền viện.',
    heritageCraft: 'Làng hương Thuỷ Xuân, hoa giấy Thanh Tiên, tranh làng Sình và đúc đồng Phường Đúc.',
    localTaste: 'Bún bò Huế, cơm hến, bánh bèo – nậm – lọc và chè cung đình.',
    timeline: [
      { year: '1802', event: 'Kinh đô của vương triều Nguyễn bên dòng sông Hương' },
      { year: '1993', event: 'Quần thể Di tích Cố đô Huế trở thành Di sản Thế giới đầu tiên tại Việt Nam' },
      { year: '2003', event: 'Nhã nhạc Cung đình Huế được công nhận Di sản Phi vật thể' },
    ],
  },
  'ninh-binh': {
    themes: ['di-san', 'van-hoa', 'thien-nhien', 'lang-nghe'],
    identitySlogan: 'Di sản Kép Tràng An · Đất Cố đô Hoa Lư',
    culturalMeaning: 'Di sản Văn hoá & Thiên nhiên Thế giới duy nhất của Việt Nam kết hợp núi đá vôi karst, hang động xuyên thuỷ và đền cổ Hoa Lư.',
    livingCulture: 'Nếp sống thanh bình gắn với đò nan chèo tay của cộng đồng địa phương và lễ hội chùa Bái Đính.',
    heritageCraft: 'Đá mỹ nghệ Ninh Vân, thêu ren Văn Lâm và chiếu cói Kim Sơn.',
    localTaste: 'Cơm cháy Ninh Bình, dê núi Hoa Lư, miến lươn và gỏi cá nhệch.',
    timeline: [
      { year: '968', event: 'Đinh Bộ Lĩnh lập kinh đô Hoa Lư — Nhà nước Đại Cồ Việt' },
      { year: '2014', event: 'Tràng An được UNESCO ghi danh Di sản Văn hoá & Thiên nhiên Thế giới' },
    ],
  },
  'lao-cai': {
    themes: ['thien-nhien', 'van-hoa', 'lang-nghe', 'le-hoi'],
    identitySlogan: 'Thủ phủ Mây núi Tây Bắc · Sa Pa & Mù Cang Chải',
    culturalMeaning: 'Những thửa ruộng bậc thang kiệt tác kiến tạo bởi đôi tay đồng bào H’Mông, Dao Đỏ, Tày dọc dãy Hoàng Liên Sơn.',
    livingCulture: 'Chợ phiên vùng cao, nghi thức múa khèn, tắm lá thuốc Dao Đỏ và văn hoá bản làng giữa biển mây.',
    heritageCraft: 'Dệt thổ cẩm lanh nhuộm chàm, chạm bạc truyền thống và vẽ sáp ong trên vải.',
    localTaste: 'Cá hồi Sa Pa, thắng cố vùng cao, xôi ngũ sắc và gà đen bản.',
    timeline: [
      { year: '2007', event: 'Ruộng bậc thang Mù Cang Chải xếp hạng Danh thắng Quốc gia' },
      { year: '2019', event: 'Tri thức dân gian ruộng bậc thang được vinh danh Di sản Quốc gia' },
    ],
  },
  'tuyen-quang': {
    themes: ['di-san', 'thien-nhien', 'van-hoa', 'le-hoi'],
    identitySlogan: 'Công viên Địa chất Toàn cầu & Thủ đô Khu Giải phóng',
    culturalMeaning: 'Hội tụ Cao nguyên đá Đồng Văn UNESCO, hẻm vực Tu Sản sâu nhất Đông Nam Á và di tích lịch sử Tân Trào.',
    livingCulture: 'Chợ tình Khâu Vai, lễ hội nhảy lửa người Pà Thẻn và nếp nhà trình tường vàng trên vách đá.',
    heritageCraft: 'Dệt lanh Lùng Tám, rèn đúc truyền thống và chế biến trà Shan tuyết cổ thụ.',
    localTaste: 'Cháo ấu tẩu, phở ngô Đồng Văn, mật ong bạc hà và thịt trâu gác bếp.',
    timeline: [
      { year: '1945', event: 'Tân Trào – Thủ đô Khu Giải phóng trong Cách mạng Tháng Tám' },
      { year: '2010', event: 'Cao nguyên đá Đồng Văn gia nhập Mạng lưới Công viên Địa chất Toàn cầu UNESCO' },
    ],
  },
  'quang-tri': {
    themes: ['di-san', 'thien-nhien', 'van-hoa'],
    identitySlogan: 'Vương quốc Hang động Phong Nha – Kẻ Bàng & Dòng Thạch Hãn',
    culturalMeaning: 'Sở hữu hang Sơn Đoòng lớn nhất thế giới, Động Thiên Đường kỳ vĩ và không gian ký ức lịch sử miền Trung.',
    livingCulture: 'Mô hình du lịch cộng đồng gắn với bảo tồn rừng di sản và đón tiếp du khách khám phá hang động bền vững.',
    heritageCraft: 'Nghề làm nón lá Ba Đồn, đan mây tre truyền thống vùng Phong Nha.',
    localTaste: 'Cháo canh cá lóc, khoai deo Quảng Bình và bánh khoái miền Trung.',
    timeline: [
      { year: '2003', event: 'VQG Phong Nha – Kẻ Bàng được UNESCO ghi danh Di sản Thiên nhiên Thế giới' },
      { year: '2009', event: 'Công bố phát hiện Hang Sơn Đoòng – hang động lớn nhất hành tinh' },
    ],
  },
  'vinh-long': {
    themes: ['lang-nghe', 'van-hoa', 'am-thuc', 'le-hoi'],
    identitySlogan: 'Di sản Gốm đỏ Mang Thít & Xứ dừa Sông nước Cửu Long',
    culturalMeaning: 'Vùng đất tụ hội văn hoá Kinh – Khmer – Hoa, di sản Đờn ca tài tử và vương quốc lò gạch gốm trăm tuổi ven sông Cổ Chiên.',
    livingCulture: 'Lễ hội Ok Om Bok Chùa Hang, chợ nổi miệt vườn và sinh hoạt đờn ca tài tử dưới rặng dừa.',
    heritageCraft: 'Nghề gốm đỏ Mang Thít, thủ công mỹ nghệ từ dừa Bến Tre và dệt chiếu Cà Hom.',
    localTaste: 'Bánh tét lá cẩm, kẹo dừa truyền thống, cá tai tượng chiên xù và trái cây cù lao.',
    timeline: [
      { year: '2013', event: 'Nghệ thuật Đờn ca tài tử Nam Bộ được UNESCO công nhận Di sản Phi vật thể' },
      { year: '2024', event: 'Quy hoạch bảo tồn Di sản Đương đại Lò gạch Gốm Mang Thít' },
    ],
  },
  'can-tho': {
    themes: ['van-hoa', 'am-thuc', 'le-hoi', 'lang-nghe'],
    identitySlogan: 'Thủ phủ Miền Tây & Văn hoá Chợ nổi Cái Răng',
    culturalMeaning: 'Trung tâm văn hoá thương hồ sông Hậu nơi giữ nguyên nhịp giao thương trên ghe xuồng từ thuở khẩn hoang.',
    livingCulture: 'Văn hoá chợ nổi lúc 5 giờ sáng, đình Bình Thuỷ cổ kính và lễ hội bánh dân gian Nam Bộ.',
    heritageCraft: 'Làng nghề bánh tráng Thuận Hưng, đan lờ lợp Cần Thơ và mộc dân dụng miền Tây.',
    localTaste: 'Hủ tiếu trên ghe, lẩu mắm miền Tây, bánh cống và vịt nấu chao.',
    timeline: [
      { year: '2016', event: 'Văn hoá Chợ nổi Cái Răng được công nhận Di sản Văn hoá Phi vật thể Quốc gia' },
    ],
  },
  'tp-ho-chi-minh': {
    themes: ['di-san', 'van-hoa', 'am-thuc', 'thien-nhien'],
    identitySlogan: 'Siêu đô thị Sáng tạo · Giao thoa Di sản & Biển đảo',
    culturalMeaning: 'Nơi di sản kiến trúc Sài Gòn xưa hoà cùng nhịp sống sáng tạo, kết nối biển Vũng Tàu và quần đảo Côn Đảo.',
    livingCulture: 'Văn hoá cà phê bệt, không gian nghệ thuật đương đại, phố ẩm thực đêm và cộng đồng thiết kế trẻ.',
    heritageCraft: 'Thiết kế thủ công đương đại, sơn mài truyền thống và gốm mỹ nghệ Lái Thiêu.',
    localTaste: 'Cơm tấm Sài Gòn, bánh mì, hủ tiếu Nam Vang và hải sản Côn Đảo.',
    timeline: [
      { year: '1891', event: 'Khánh thành công trình Bưu điện Trung tâm Sài Gòn' },
      { year: '2025', event: 'Mở rộng không gian đô thị – biển đảo kết nối TP.HCM, Bình Dương và Bà Rịa – Vũng Tàu' },
    ],
  },
};

export interface FullAtlasProvince {
  province: ProvinceInfo;
  region: RegionInfo;
  meta: AtlasProvinceMeta;
}

const ALL_THEMES_CYCLE: Exclude<AtlasThemeKey, 'all'>[][] = [
  ['di-san', 'van-hoa', 'thien-nhien'],
  ['lang-nghe', 'van-hoa', 'am-thuc'],
  ['thien-nhien', 'le-hoi', 'van-hoa'],
  ['di-san', 'lang-nghe', 'le-hoi'],
];

const normalizeAtlasText = (input: string) =>
  (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

const extractPostImageUrl = (post: any): string =>
  post?.image?.sourceUrl || (Array.isArray(post?.images) && post.images[0]) || post?.image_url || '';

const isFoodPost = (post: any, url: string): boolean => {
  const cat = normalizeAtlasText(post?.category || '');
  const catLabel = normalizeAtlasText(post?.categoryLabel || '');
  return (
    cat === 'am-thuc' ||
    cat === 'am thuc' ||
    catLabel === 'am thuc' ||
    url.includes('/images/cuisine/')
  );
};

const getAtlasCategoryRank = (post: any, url: string): number => {
  if (isFoodPost(post, url)) return 3;
  const cat = normalizeAtlasText(post?.category || '');
  if (cat === 'di-san') return 0;
  if (cat === 'for-you' || cat === 'trai-nghiem' || cat === 'lang-nghe' || cat === 'con-nguoi') return 1;
  return 2;
};

/**
 * Lấy bộ ảnh tuyển chọn riêng cho Bản đồ Triển lãm 34 tỉnh/thành (độc lập hoàn toàn với FOR YOU).
 */
export function getCuratedAtlasPhotos(provinceSlug: string, limit = 5): AtlasPhotoItem[] {
  const items = ATLAS_CURATED_GALLERY[provinceSlug] || [];
  return items.slice(0, limit).map((item) => ({
    url: item.url,
    landmark: item.landmark,
    note: item.note,
  }));
}

/**
 * Trích tối đa 5 ảnh đại diện từ danh sách bài đăng thật của FOR YOU lọc theo tỉnh.
 * Không dùng kho ảnh nháp hay nhân bản dữ liệu.
 * Luôn ưu tiên di sản/cảnh quan/văn hoá lên vị trí 1, 2, 3 và đẩy ẩm thực xuống sau để giữ đúng flow triển lãm.
 */
export function pickProvincePhotosFromForYou(
  posts: Array<any>,
  provinceName: string,
  limit = 5
): AtlasPhotoItem[] {
  const target = normalizeAtlasText(provinceName);
  if (!target || !Array.isArray(posts)) return [];

  const matched = posts
    .filter((p) => {
      const pProv = normalizeAtlasText(p.province || p.location || '');
      return pProv === target || pProv.includes(target) || target.includes(pProv);
    })
    .map((post, idx) => {
      const url = extractPostImageUrl(post);
      return { post, url, idx, rank: getAtlasCategoryRank(post, url) };
    })
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx));

  const seenUrls = new Set<string>();
  const result: AtlasPhotoItem[] = [];

  for (const { post, url } of matched) {
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    result.push({
      id: post.databaseId || post.id,
      slug: post.slug,
      sku: post.sku,
      url,
      landmark: post.title || post.name || provinceName,
      note: post.desc || post.location || provinceName,
      author: post.author || post.author_name,
      categoryLabel: post.categoryLabel,
    });
    if (result.length >= limit) break;
  }

  return result;
}

export function getAllAtlasProvinces(): FullAtlasProvince[] {
  const list: FullAtlasProvince[] = [];
  let idx = 0;

  for (const region of VIETNAM_REGIONS) {
    for (const province of region.provinces) {
      const coord = ATLAS_COORDS[province.slug] || { x: 240, y: 400, geo: '16.00°N, 106.00°E' };
      const rich = RICH_PROVINCES[province.slug] || {};

      const meta: AtlasProvinceMeta = {
        svgX: coord.x,
        svgY: coord.y,
        geoCoords: coord.geo,
        themes: rich.themes || ALL_THEMES_CYCLE[idx % ALL_THEMES_CYCLE.length]!,
        identitySlogan: rich.identitySlogan || `${province.name} · Bản sắc ${region.name}`,
        culturalMeaning:
          rich.culturalMeaning ||
          `${province.tagline} Gắn kết giá trị văn hoá cộng đồng, cảnh quan đặc sắc và các điểm đến tiêu biểu của ${region.name}.`,
        livingCulture:
          rich.livingCulture ||
          `Đời sống bản địa mộc mạc tại ${province.name} với các sinh hoạt cộng đồng, lễ hội truyền thống và tinh thần hiếu khách vùng ${region.name}.`,
        heritageCraft:
          rich.heritageCraft ||
          `Lưu giữ hệ thống di tích, cảnh quan di sản và nghề thủ công truyền thống gắn bó lâu đời với cư dân ${province.name}.`,
        localTaste:
          rich.localTaste ||
          `Hương vị ẩm thực đặc trưng vùng ${region.name} được chế biến từ nông sản và sản vật bản địa tươi ngon theo mùa.`,
        timeline: rich.timeline || [
          { year: 'Truyền thống', event: `Hình thành không gian văn hoá – làng nghề bản địa tại ${province.name}` },
          { year: '2025–2026', event: `Đưa di sản & trải nghiệm ${province.name} lên Bản đồ Số VINALENS` },
        ],
      };

      list.push({
        province,
        region,
        meta,
      });
      idx++;
    }
  }

  return list;
}

export function getAtlasProvinceBySlug(slug: string): FullAtlasProvince | null {
  return getAllAtlasProvinces().find((item) => item.province.slug === slug) || null;
}
