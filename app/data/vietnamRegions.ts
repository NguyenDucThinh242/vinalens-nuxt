export interface ProvinceInfo {
  name: string;
  slug: string;
  image: string;
  galleryImages: string[];
  tagline: string;
  bestTime: string;
  climate: string;
  transport: string;
  about: string;
  highlights: Array<{ name: string; desc: string }>;
}

export interface RegionInfo {
  index: number;
  name: string;
  shortName: string;
  slug: string;
  desc: string;
  heritageTitle: string;
  heritagePoints: string[];
  heroImage: string;
  galleryImages: string[];
  provinces: ProvinceInfo[];
}

export function slugifyVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const p = (
  name: string,
  image: string,
  tagline: string,
  bestTime: string,
  climate: string,
  transport: string,
  about: string,
  highlights: Array<{ name: string; desc: string }>
): ProvinceInfo => {
  const slug = slugifyVi(name);
  return {
    name,
    slug,
    image,
    galleryImages: [1, 2, 3, 4, 5].map((n) => `/images/provinces/${slug}-0${n}.jpg`),
    tagline,
    bestTime,
    climate,
    transport,
    about,
    highlights,
  };
};

export const VIETNAM_REGIONS: RegionInfo[] = [
  {
    index: 0,
    name: 'Trung du & miền núi Bắc Bộ',
    shortName: 'TRUNG DU & MIỀN NÚI BẮC BỘ',
    slug: 'trung-du-mien-nui-bac-bo',
    desc: 'Ruộng bậc thang kỳ vĩ, những cung đường đèo săn mây và sắc màu chợ phiên vùng cao.',
    heritageTitle: 'Vùng núi cao & bản sắc vùng cao',
    heritagePoints: [
      'Chinh phục tứ đại đỉnh đèo, săn mây và mùa lúa chín vàng trên ruộng bậc thang.',
      'Trải nghiệm văn hoá chợ phiên, ẩm thực bản địa và homestay giữa thung lũng.',
    ],
    heroImage: '/images/provinces/tuyen-quang-01.jpg',
    galleryImages: ['/images/provinces/tuyen-quang-01.jpg', '/images/provinces/lao-cai-01.jpg', '/images/provinces/cao-bang-01.jpg', '/images/provinces/son-la-01.jpg', '/images/provinces/thai-nguyen-01.jpg'],
    provinces: [
      p(
        'Tuyên Quang',
        '/images/provinces/tuyen-quang-01.jpg',
        'Cao nguyên đá Đồng Văn, sông Nho Quế xanh ngọc và rừng nguyên sinh Na Hang.',
        'Tháng 9 – Tháng 11 & Tháng 2 – Tháng 4',
        'Khí hậu núi cao mát mẻ, mùa thu se lạnh có hoa tam giác mạch rực rỡ.',
        'Xe khách giường nằm hoặc tự lái từ Hà Nội theo cao tốc Nội Bài – Lào Cai / Quốc lộ 2 (5–7 giờ).',
        'Vùng đất hội tụ vẻ đẹp hùng vĩ của công viên địa chất toàn cầu cao nguyên đá, đèo Mã Pí Lèng và bản làng dân tộc H’Mông, Tày, Dao.',
        [
          { name: 'Sông Nho Quế & Hẻm Tu Sản', desc: 'Chèo thuyền kayak giữa vách đá dựng đứng sâu nhất Đông Nam Á.' },
          { name: 'Thác Mơ Na Hang', desc: 'Hồ thuỷ điện xanh biếc giữa núi rừng nguyên sinh.' },
        ]
      ),
      p(
        'Cao Bằng',
        '/images/provinces/cao-bang-01.jpg',
        'Thác Bản Giốc hùng vĩ, núi non trùng điệp và Công viên địa chất toàn cầu UNESCO Non nước Cao Bằng.',
        'Tháng 9 – Tháng 11 / Tháng 2 – Tháng 3',
        'Khí hậu miền núi mát mẻ; mùa thu nước thác trong xanh và lúa chín vàng ven bờ.',
        'Đường bộ từ Hà Nội (6–8 giờ đi xe khách hoặc xe giường nằm đêm).',
        'Cao Bằng níu chân du khách bởi thác Bản Giốc, động Ngườm Ngao, hồ Thang Hen và di tích lịch sử Pác Bó mang đậm dấu ấn văn hoá Tày, Nùng.',
        [
          { name: 'Thác Bản Giốc', desc: 'Một trong những thác nước tự nhiên đẹp và hùng vĩ nhất Việt Nam.' },
          { name: 'Động Ngườm Ngao & Hồ Thang Hen', desc: 'Hệ thống hang động thạch nhũ và hồ nước trên núi độc đáo.' },
        ]
      ),
      p(
        'Lào Cai',
        '/images/provinces/lao-cai-01.jpg',
        'Ruộng bậc thang Mù Cang Chải – Sa Pa, đỉnh Fansipan và chợ phiên vùng cao.',
        'Tháng 9 – Tháng 10 (mùa lúa chín) & Tháng 12 – Tháng 2 (săn mây)',
        'Mát mẻ quanh năm, mùa đông có thể có băng tuyết trên đỉnh cao.',
        'Cao tốc Nội Bài – Lào Cai (4–5 giờ từ Hà Nội) hoặc tàu hoả đêm.',
        'Sở hữu nóc nhà Đông Dương Fansipan cùng những thửa ruộng bậc thang uốn lượn như dải lụa vàng mỗi độ thu về.',
        [
          { name: 'Ruộng bậc thang Mù Cang Chải & Sa Pa', desc: 'Di sản danh thắng quốc gia rực rỡ mùa nước đổ và mùa lúa chín.' },
          { name: 'Đỉnh Fansipan', desc: 'Săn biển mây bồng bềnh trên độ cao 3.143m.' },
        ]
      ),
      p('Lai Châu', '/images/provinces/lai-chau-01.jpg', 'Đèo Ô Quy Hồ, đỉnh Pu Ta Leng và bản Sin Suối Hồ.', 'Tháng 10 – Tháng 4', 'Mát mẻ, nhiều mây mù vào sáng sớm.', 'Xe khách từ Hà Nội hoặc qua Sa Pa.', 'Miền đất biên viễn hoang sơ dành cho tín đồ trekking và săn mây.', [{ name: 'Đỉnh Bạch Mộc Lương Tử', desc: 'Cung trekking săn biển mây nổi tiếng Tây Bắc.' }]),
      p('Thái Nguyên', '/images/provinces/thai-nguyen-01.jpg', 'Đồi chè Tân Cương xanh mướt và hồ Núi Cốc thơ mộng.', 'Quanh năm', 'Ôn hoà, dễ chịu.', 'Cao tốc Hà Nội – Thái Nguyên (1,5 giờ).', 'Thủ phủ chè nổi tiếng với những đồi chè thoai thoải và không gian văn hoá trà đặc sắc.', [{ name: 'Đồi chè Tân Cương', desc: 'Check-in bình minh trên đồi chè xanh ngát.' }]),
      p('Điện Biên', '/images/provinces/dien-bien-01.jpg', 'Cánh đồng Mường Thanh, đèo Pha Đin và hoa ban trắng tháng 3.', 'Tháng 3 & Tháng 10 – Tháng 12', 'Khí hậu núi cao nắng ấm ban ngày, mát ban đêm.', 'Bay thẳng từ Hà Nội hoặc xe khách qua Quốc lộ 6.', 'Vùng đất lịch sử hào hùng kết hợp cảnh quan núi non hùng vĩ cực Tây.', [{ name: 'Đèo Pha Đin', desc: 'Một trong tứ đại đỉnh đèo của vùng Tây Bắc.' }]),
      p('Lạng Sơn', '/images/provinces/lang-son-01.jpg', 'Đỉnh Mẫu Sơn mờ sương, thành nhà Mạc và ẩm thực xứ Lạng.', 'Tháng 10 – Tháng 3', 'Mát lạnh, mùa đông nhiều sương mù.', 'Cao tốc Bắc Giang – Lạng Sơn (2,5 giờ từ Hà Nội).', 'Cửa ngõ Đông Bắc nổi bật với núi Mẫu Sơn và văn hoá ẩm thực đặc sắc.', [{ name: 'Đỉnh Mẫu Sơn', desc: 'Ngắm biển mây và kiến trúc biệt thự cổ.' }]),
      p('Sơn La', '/images/provinces/son-la-01.jpg', 'Thảo nguyên Mộc Châu và thiên đường mây Tà Xùa.', 'Tháng 11 – Tháng 3', 'Mát mẻ quanh năm, mùa xuân ngập tràn hoa mận, hoa đào.', 'Quốc lộ 6 từ Hà Nội (4–5 giờ).', 'Thiên đường thảo nguyên xanh mướt, đồi chè trái tim và sống lưng khủng long Tà Xùa.', [{ name: 'Tà Xùa & Mộc Châu', desc: 'Săn mây sáng sớm và ngắm mùa hoa cải, hoa mận.' }]),
      p('Phú Thọ', '/images/provinces/phu-tho-01.jpg', 'Đất Tổ Đền Hùng, đồi chè Long Cốc và thung lũng Mai Châu – Hoà Bình.', 'Tháng 3 – Tháng 5 & Tháng 9 – Tháng 11', 'Ôn hoà, dễ đi cuối tuần.', 'Chỉ 1,5 – 2,5 giờ di chuyển từ Hà Nội.', 'Hội tụ cội nguồn văn hoá dân tộc và những đồi chè bát úp đẹp như tranh vẽ.', [{ name: 'Đồi chè Long Cốc', desc: 'Hàng trăm quả đồi chè tròn như ốc đảo xanh trong sương sớm.' }]),
    ],
  },
  {
    index: 1,
    name: 'Đồng bằng sông Hồng',
    shortName: 'ĐỒNG BẰNG SÔNG HỒNG',
    slug: 'dong-bang-song-hong',
    desc: 'Trái tim di sản UNESCO, phố cổ nghìn năm văn hiến, vịnh đá vôi và non nước Tràng An.',
    heritageTitle: 'Trái tim di sản',
    heritagePoints: [
      'Khám phá các di sản mang biểu tượng của UNESCO và nét văn hoá nghìn năm.',
      'Trải nghiệm các làng nghề truyền thống, nghệ thuật địa phương và nhịp sống phố thị.',
    ],
    heroImage: '/images/provinces/ha-noi-01.jpg',
    galleryImages: ['/images/provinces/ha-noi-01.jpg', '/images/provinces/quang-ninh-01.jpg', '/images/provinces/ninh-binh-01.jpg', '/images/provinces/hai-phong-01.jpg', '/images/provinces/bac-ninh-01.jpg'],
    provinces: [
      p('Hà Nội', '/images/provinces/ha-noi-01.jpg', 'Thủ đô nghìn năm văn hiến với 36 phố phường, Hồ Gươm và ẩm thực tinh tế.', 'Tháng 9 – Tháng 11 (Mùa thu) & Tháng 3 – Tháng 4', '4 mùa rõ rệt; mùa thu nắng vàng dịu nhẹ.', 'Sân bay Nội Bài, tàu hoả hoặc cao tốc kết nối mọi vùng.', 'Nơi giao thoa giữa kiến trúc Pháp cổ, phố cổ trầm mặc và nhịp sống sáng tạo hiện đại.', [{ name: 'Hồ Hoàn Kiếm & Phố Cổ', desc: 'Đi dạo buổi sáng, thưởng thức cà phê trứng và phở truyền thống.' }]),
      p('Quảng Ninh', '/images/provinces/quang-ninh-01.jpg', 'Vịnh Hạ Long kỳ quan thiên nhiên thế giới, Yên Tử và đảo Cô Tô.', 'Tháng 4 – Tháng 6 & Tháng 9 – Tháng 11', 'Nắng đẹp, biển êm thuận lợi cho du thuyền và chèo kayak.', 'Cao tốc Hà Nội – Hải Phòng – Hạ Long chỉ 2,5 giờ.', 'Điểm đến biển đảo và du lịch tâm linh hàng đầu miền Bắc.', [{ name: 'Vịnh Hạ Long & Hang Sửng Sốt', desc: 'Ngủ đêm trên du thuyền và chèo kayak xuyên hang luồn.' }]),
      p('Bắc Ninh', '/images/provinces/bac-ninh-01.jpg', 'Miền Quan họ mượt mà với đình làng cổ, tranh Đông Hồ và chùa Dâu.', 'Tháng 1 – Tháng 3 âm lịch (Mùa lễ hội)', 'Ôn hoà vùng đồng bằng Bắc Bộ.', 'Cách Hà Nội chỉ 35–45 phút qua Quốc lộ 1A.', 'Cái nôi của dân ca Quan họ và nhiều di tích Phật giáo lâu đời.', [{ name: 'Làng tranh Đông Hồ & Chùa Phật Tích', desc: 'Tìm hiểu nghề làm tranh dân gian trên giấy điệp.' }]),
      p('Hải Phòng', '/images/provinces/hai-phong-01.jpg', 'Thành phố hoa phượng đỏ, quần đảo Cát Bà – Lan Hạ và food tour nức tiếng.', 'Tháng 4 – Tháng 10', 'Mùa hè nắng rực rỡ, thích hợp nghỉ dưỡng biển đảo.', 'Cao tốc Hà Nội – Hải Phòng (1,5 giờ) hoặc sân bay Cát Bi.', 'Cảng biển sôi động kết hợp thiên nhiên nguyên sơ của vịnh Lan Hạ.', [{ name: 'Vịnh Lan Hạ & Cát Bà', desc: 'Tắm biển, leo núi và ngắm bình minh trên vịnh.' }]),
      p('Hưng Yên', '/images/provinces/hung-yen-01.jpg', 'Phố Hiến xưa, làng hương Cao Thôn và những vùng nhãn lồng trù phú.', 'Tháng 7 – Tháng 8 (Mùa nhãn) & Mùa lễ hội xuân', 'Ôn hoà đồng bằng.', 'Cách Hà Nội 45–60 phút đi đường bộ.', 'Vùng đất lưu giữ nhiều dấu tích thương cảng Phố Hiến cổ kính.', [{ name: 'Làng hương Cao Thôn & Phố Hiến', desc: 'Trải nghiệm phơi hương truyền thống rực sắc đỏ.' }]),
      p('Ninh Bình', '/images/provinces/ninh-binh-01.jpg', 'Quần thể danh thắng Tràng An, Tam Cốc – Bích Động và Hang Múa.', 'Tháng 5 – Tháng 6 (Mùa lúa Tam Cốc) & Tháng 2 – Tháng 4', 'Mát mẻ khi đi đò trên sông Ngô Đồng.', 'Chỉ 1,5 giờ đi cao tốc hoặc tàu hoả từ Hà Nội.', 'Được ví như "Vịnh Hạ Long trên cạn" với núi đá vôi trùng điệp và di sản cố đô Hoa Lư.', [{ name: 'Tràng An & Hang Múa', desc: 'Ngồi đò xuyên hang động và ngắm toàn cảnh từ đỉnh Ngọa Long.' }]),
    ],
  },
  {
    index: 2,
    name: 'Bắc Trung Bộ',
    shortName: 'BẮC TRUNG BỘ',
    slug: 'bac-trung-bo',
    desc: 'Cố đô Huế trầm mặc, kỳ quan hang động Phong Nha – Kẻ Bàng và dải bờ biển hoang sơ.',
    heritageTitle: 'Di sản Cố đô & Hang động kỳ vĩ',
    heritagePoints: [
      'Khám phá Hoàng thành Huế, lăng tẩm triều Nguyễn và nhã nhạc cung đình.',
      'Thám hiểm hệ thống hang động tráng lệ bậc nhất thế giới tại Quảng Trị – Quảng Bình.',
    ],
    heroImage: '/images/provinces/hue-01.jpg',
    galleryImages: ['/images/provinces/hue-01.jpg', '/images/provinces/quang-tri-01.jpg', '/images/provinces/thanh-hoa-01.jpg', '/images/provinces/nghe-an-01.jpg', '/images/provinces/ha-tinh-01.jpg'],
    provinces: [
      p('Huế', '/images/provinces/hue-01.jpg', 'Cố đô mộng mơ bên dòng sông Hương, Festival Huế và ẩm thực cung đình.', 'Tháng 3 – Tháng 8', 'Nắng ráo mùa hè, se lạnh lãng mạn vào cuối thu.', 'Sân bay Phú Bài hoặc tàu hoả qua đèo Hải Vân.', 'Nơi lưu giữ nguyên vẹn quần thể di tích Cố đô Huế cùng nhịp sống chậm rãi, sâu lắng.', [{ name: 'Đại Nội Huế & Chùa Thiên Mụ', desc: 'Dạo bước trong không gian lịch sử bên bờ sông Hương.' }]),
      p('Quảng Trị', '/images/provinces/quang-tri-01.jpg', 'Vương quốc hang động Phong Nha – Kẻ Bàng, dòng Thạch Hãn và đảo Cồn Cỏ.', 'Tháng 3 – Tháng 8', 'Nắng ấm, nước sông suối xanh ngọc.', 'Sân bay Đồng Hới hoặc tàu hoả Bắc – Nam.', 'Vùng đất hội tụ kỳ quan thiên nhiên hang động và những trang sử hào hùng.', [{ name: 'Động Thiên Đường & Suối Nước Moọc', desc: 'Chiêm ngưỡng thạch nhũ kỳ ảo và chèo kayak giữa rừng.' }]),
      p('Thanh Hóa', '/images/provinces/thanh-hoa-01.jpg', 'Khu bảo tồn Pù Luông, biển Sầm Sơn và Thành Nhà Hồ.', 'Tháng 5 – Tháng 10', 'Mát mẻ ở Pù Luông, nắng đẹp ven biển.', 'Cao tốc Bắc – Nam chỉ 2,5 giờ từ Hà Nội.', 'Sở hữu từ biển xanh, di sản đá Thành Nhà Hồ đến ruộng bậc thang Pù Luông.', [{ name: 'Pù Luông', desc: 'Thung lũng xanh yên bình với guồng nước tre truyền thống.' }]),
      p('Nghệ An', '/images/provinces/nghe-an-01.jpg', 'Bãi biển Cửa Lò, đồi chè Thanh Chương và vườn quốc gia Pù Mát.', 'Tháng 4 – Tháng 8', 'Nắng nhiều mùa hè, thích hợp du lịch biển & sinh thái.', 'Sân bay Vinh hoặc cao tốc Bắc – Nam.', 'Miền đất giàu truyền thống văn hoá ví giặm và cảnh quan thiên nhiên đa dạng.', [{ name: 'Đảo chè Thanh Chương', desc: 'Những ốc đảo chè xanh mướt giữa lòng hồ nước.' }]),
      p('Hà Tĩnh', '/images/provinces/ha-tinh-01.jpg', 'Bãi biển Thiên Cầm, hồ Kẻ Gỗ và di tích đại thi hào Nguyễn Du.', 'Tháng 4 – Tháng 8', 'Khí hậu biển nắng ấm.', 'Quốc lộ 1A, cao tốc hoặc tàu hoả.', 'Vẻ đẹp mộc mạc của biển Thiên Cầm và núi Hồng Lĩnh.', [{ name: 'Biển Thiên Cầm', desc: 'Bãi biển hình cánh cung yên bình nước trong vắt.' }]),
    ],
  },
  {
    index: 3,
    name: 'Nam Trung Bộ & Tây Nguyên',
    shortName: 'NAM TRUNG BỘ & TÂY NGUYÊN',
    slug: 'nam-trung-bo-tay-nguyen',
    desc: 'Khám phá Hội An cổ kính, những bãi biển ngập nắng, hòn đảo nghỉ dưỡng và cao nguyên đại ngàn.',
    heritageTitle: 'Giao thoa biển xanh & đại ngàn',
    heritagePoints: [
      'Từ phố cổ đèn lồng Hội An, bán đảo Sơn Trà đến vịnh biển Khánh Hoà.',
      'Hoà mình vào không gian văn hoá Cồng chiêng Tây Nguyên và cao nguyên hoa Đà Lạt.',
    ],
    heroImage: '/images/provinces/da-nang-01.jpg',
    galleryImages: ['/images/provinces/da-nang-01.jpg', '/images/provinces/khanh-hoa-01.jpg', '/images/provinces/gia-lai-01.jpg', '/images/provinces/lam-dong-01.jpg', '/images/provinces/dak-lak-01.jpg'],
    provinces: [
      p('Đà Nẵng', '/images/provinces/da-nang-01.jpg', 'Thành phố đáng sống với cầu Rồng, bán đảo Sơn Trà và phố cổ Hội An.', 'Tháng 2 – Tháng 8', 'Nắng đẹp, biển trong xanh, mùa hè sôi động lễ hội pháo hoa DIFF.', 'Sân bay Quốc tế Đà Nẵng kết nối thẳng khắp cả nước.', 'Điểm giao thoa hoàn hảo giữa đô thị biển hiện đại, Ngũ Hành Sơn và di sản Hội An lung linh đèn lồng.', [{ name: 'Phố cổ Hội An & Bà Nà Hills', desc: 'Thả hoa đăng trên sông Hoài và ngắm hoàng hôn từ đỉnh núi Chúa.' }]),
      p('Quảng Ngãi', '/images/provinces/quang-ngai-01.jpg', 'Đảo Lý Sơn kỳ vĩ với vách đá núi lửa và cao nguyên Măng Đen mờ sương.', 'Tháng 4 – Tháng 8', 'Biển Lý Sơn êm và trong xanh nhất vào mùa hè.', 'Sân bay Chu Lai hoặc tàu ra cảng Sa Kỳ.', 'Kết hợp độc đáo giữa đảo tỏi Lý Sơn và rừng thông Măng Đen mát lành.', [{ name: 'Đảo Lý Sơn & Măng Đen', desc: 'Ngắm cổng Tò Vò và bình minh trên đỉnh Hang Câu.' }]),
      p('Gia Lai', '/images/provinces/gia-lai-01.jpg', 'Biển Hồ Pleiku, văn hoá Cồng chiêng Tây Nguyên và bờ biển Quy Nhơn – Eo Gió.', 'Tháng 11 – Tháng 4', 'Mùa khô nắng vàng rực rỡ, hoa dã quỳ nở cuối thu.', 'Sân bay Pleiku hoặc sân bay Phù Cát.', 'Miền đất của những đồi cà phê bazan, nhà rông và bãi biển Kỳ Co – Eo Gió tuyệt đẹp.', [{ name: 'Eo Gió & Biển Hồ Pleiku', desc: 'Cung đường ven biển xanh ngắt và hồ nước núi lửa đại ngàn.' }]),
      p('Đắk Lắk', '/images/provinces/dak-lak-01.jpg', 'Thủ phủ cà phê Buôn Ma Thuột, thác Dray Nur và gành Đá Đĩa Phú Yên.', 'Tháng 11 – Tháng 4', 'Nắng ráo mùa khô, mát mẻ quanh thác nước.', 'Sân bay Buôn Ma Thuột hoặc Tuy Hoà.', 'Hội tụ hùng vĩ của thác nước đại ngàn và bờ biển hoa vàng trên cỏ xanh.', [{ name: 'Thác Dray Nur & Gành Đá Đĩa', desc: 'Kỳ quan địa chất hình lục giác độc nhất bên bờ biển.' }]),
      p('Khánh Hòa', '/images/provinces/khanh-hoa-01.jpg', 'Vịnh Nha Trang, vịnh Ninh Vân và cung đường biển Vĩnh Hy – Ninh Thuận.', 'Tháng 3 – Tháng 9', 'Nắng ấm quanh năm, ít bão, biển lặng.', 'Sân bay Cam Ranh hoặc cao tốc từ TP.HCM.', 'Thiên đường vịnh biển, lặn san hô và tháp Chăm cổ kính.', [{ name: 'Vịnh Vĩnh Hy & Nha Trang', desc: 'Ngắm san hô tàu đáy kính và cung đường ven biển đẹp nhất Việt Nam.' }]),
      p('Lâm Đồng', '/images/provinces/lam-dong-01.jpg', 'Thành phố sương mù Đà Lạt, đồi thông, hoa dã quỳ và biển Mũi Né nắng gió.', 'Tháng 10 – Tháng 4', 'Đà Lạt se lạnh 15–22°C; vùng duyên hải nắng ấm.', 'Sân bay Liên Khương hoặc cao tốc Dầu Giây – Phan Thiết.', 'Từ rừng thông lãng mạn cao nguyên đến đồi cát bay rực nắng.', [{ name: 'Đà Lạt & Đồi Cát Mũi Né', desc: 'Săn mây Cầu Đất, cà phê rừng thông và trượt cát bình minh.' }]),
    ],
  },
  {
    index: 4,
    name: 'Đông Nam Bộ',
    shortName: 'ĐÔNG NAM BỘ',
    slug: 'dong-nam-bo',
    desc: 'Nhịp sống đô thị sôi động bậc nhất, kiến trúc di sản, vườn quốc gia và biển Vũng Tàu – Côn Đảo.',
    heritageTitle: 'Đô thị năng động & Thiên nhiên xanh',
    heritagePoints: [
      'Khám phá nhịp sống sáng tạo, café – ẩm thực đường phố và di sản kiến trúc Sài Gòn.',
      'Nghỉ dưỡng cuối tuần tại rừng Nam Cát Tiên, núi Bà Đen và biển Vũng Tàu.',
    ],
    heroImage: '/images/provinces/tp-ho-chi-minh-01.jpg',
    galleryImages: ['/images/provinces/tp-ho-chi-minh-01.jpg', '/images/provinces/tay-ninh-01.jpg', '/images/provinces/dong-nai-01.jpg'],
    provinces: [
      p('TP. Hồ Chí Minh', '/images/provinces/tp-ho-chi-minh-01.jpg', 'Siêu đô thị năng động, Bưu điện Thành phố, biển Vũng Tàu và quần đảo Côn Đảo.', 'Tháng 12 – Tháng 4 (Mùa khô)', 'Nắng ấm quanh năm, hai mùa mưa nắng rõ rệt.', 'Sân bay Tân Sơn Nhất, metro, cao tốc liên vùng.', 'Trung tâm kinh tế – văn hoá – ẩm thực sôi động ngày đêm.', [{ name: 'Trung tâm Sài Gòn & Côn Đảo', desc: 'Từ cà phê bệt Nhà thờ Đức Bà đến biển xanh hoang sơ Côn Đảo.' }]),
      p('Đồng Nai', '/images/provinces/dong-nai-01.jpg', 'Vườn quốc gia Cát Tiên, hồ Trị An và thác Đá Hàn xanh mát.', 'Tháng 11 – Tháng 4', 'Mát mẻ trong tán rừng nhiệt đới.', 'Chỉ 1,5 – 2 giờ từ TP.HCM qua cao tốc Long Thành.', 'Điểm cắm trại cuối tuần yêu thích của giới trẻ miền Nam.', [{ name: 'Hồ Trị An & VQG Cát Tiên', desc: 'Đạp xe xuyên rừng, ngắm bình minh và cắm trại bên hồ.' }]),
      p('Tây Ninh', '/images/provinces/tay-ninh-01.jpg', 'Núi Bà Đen nóc nhà Nam Bộ, Toà Thánh Tây Ninh và hồ Dầu Tiếng.', 'Tháng 12 – Tháng 4', 'Nắng ráo, mây vờn trên đỉnh núi vào sáng sớm.', 'Khoảng 2 giờ di chuyển bằng xe máy hoặc ô tô từ TP.HCM.', 'Hành hương tâm linh và săn mây ngay gần Sài Gòn.', [{ name: 'Đỉnh Núi Bà Đen', desc: 'Đi cáp treo ngắm toàn cảnh đồng bằng và hồ Dầu Tiếng.' }]),
    ],
  },
  {
    index: 5,
    name: 'Đồng bằng sông Cửu Long',
    shortName: 'ĐỒNG BẰNG SÔNG CỬU LONG',
    slug: 'dong-bang-song-cuu-long',
    desc: 'Văn hoá sông nước, chợ nổi Cái Răng bình minh, miệt vườn trĩu quả và đảo ngọc Phú Quốc.',
    heritageTitle: 'Miền Tây sông nước & Đảo ngọc',
    heritagePoints: [
      'Thức dậy từ 5 giờ sáng trải nghiệm thương hồ trên chợ nổi Cái Răng.',
      'Tận hưởng hoàng hôn rực rỡ tại Phú Quốc và rừng tràm Trà Sư xanh thẳm.',
    ],
    heroImage: '/images/provinces/can-tho-01.jpg',
    galleryImages: ['/images/provinces/can-tho-01.jpg', '/images/provinces/an-giang-01.jpg', '/images/provinces/ca-mau-01.jpg', '/images/provinces/dong-thap-01.jpg', '/images/provinces/vinh-long-01.jpg'],
    provinces: [
      p('Cần Thơ', '/images/provinces/can-tho-01.jpg', 'Thủ phủ miền Tây với chợ nổi Cái Răng, bến Ninh Kiều và nhà cổ Bình Thuỷ.', 'Tháng 12 – Tháng 4 & Mùa trái cây tháng 5 – Tháng 8', 'Ấm áp, dễ chịu bên sông Hậu.', 'Sân bay Cần Thơ hoặc cao tốc Mỹ Thuận – Cần Thơ (2,5 giờ từ TP.HCM).', 'Trái tim văn hoá thương hồ sông nước Cửu Long.', [{ name: 'Chợ nổi Cái Răng', desc: 'Ăn hủ tiếu, uống cà phê trên ghe vào lúc bình minh.' }]),
      p('An Giang', '/images/provinces/an-giang-01.jpg', 'Đảo ngọc Phú Quốc, rừng tràm Trà Sư và vùng Thất Sơn huyền bí.', 'Tháng 11 – Tháng 4 (Mùa khô biển êm)', 'Nắng đẹp, biển ngọc bích tại Phú Quốc; mùa nước nổi tháng 9–11 ở Trà Sư.', 'Bay thẳng đến Phú Quốc hoặc đi đường bộ qua cao tốc.', 'Kết hợp kỳ thú giữa vùng Bảy Núi, rừng tràm ngập nước và thiên đường đảo ngọc.', [{ name: 'Đảo Phú Quốc & Rừng tràm Trà Sư', desc: 'Ngắm hoàng hôn Bãi Trường và đi xuồng xuyên thảm bèo xanh.' }]),
      p('Đồng Tháp', '/images/provinces/dong-thap-01.jpg', 'Làng hoa Sa Đéc rực rỡ, vườn quốc gia Tràm Chim và cù lao xanh.', 'Tháng 12 – Tháng 2 (Mùa hoa Tết) & Mùa sen tháng 5–8', 'Mát mẻ miền sông nước.', 'Cao tốc Trung Lương – Mỹ Thuận (2 giờ từ TP.HCM).', 'Xứ sở sen hồng và nghề trồng hoa kiểng trăm năm.', [{ name: 'Làng hoa Sa Đéc', desc: 'Ngắm hàng nghìn loài hoa nở rộ trên giàn dọc bờ sông.' }]),
      p('Vĩnh Long', '/images/provinces/vinh-long-01.jpg', 'Vương quốc gạch gốm Mang Thít, cù lao An Bình và xứ dừa Bến Tre.', 'Quanh năm', 'Mát lành trong những vườn cây ăn trái.', 'Khoảng 2 giờ đi từ TP.HCM.', 'Nét đẹp mộc mạc của lò gạch cổ bên sông Cổ Chiên và miệt vườn sum suê.', [{ name: 'Làng nghề gốm Mang Thít & Cù lao An Bình', desc: 'Chèo xuồng ba lá dưới tán dừa và thưởng thức đờn ca tài tử.' }]),
      p('Cà Mau', '/images/provinces/ca-mau-01.jpg', 'Đất Mũi cực Nam Tổ quốc, rừng ngập mặn U Minh Hạ và vườn chim Bạc Liêu.', 'Tháng 12 – Tháng 4', 'Mùa khô thuận tiện đi cano xuyên rừng đước.', 'Sân bay Cà Mau hoặc cao tốc Cần Thơ – Cà Mau.', 'Nơi duy nhất trên đất liền có thể ngắm mặt trời mọc ở biển Đông và lặn ở biển Tây.', [{ name: 'Mũi Cà Mau', desc: 'Check-in cột mốc toạ độ cực Nam và thưởng thức cua biển.' }]),
    ],
  },
];

export function findRegionBySlug(slug: string): RegionInfo | undefined {
  return VIETNAM_REGIONS.find((r) => r.slug === slug);
}

export function findProvinceBySlug(slug: string): { region: RegionInfo; province: ProvinceInfo } | undefined {
  for (const region of VIETNAM_REGIONS) {
    const province = region.provinces.find((p) => p.slug === slug);
    if (province) return { region, province };
  }
  return undefined;
}
