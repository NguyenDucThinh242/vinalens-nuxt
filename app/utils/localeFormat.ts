const REGION_EN_MAP: Record<string, string> = {
  'Trung du & miền núi Bắc Bộ': 'Northern Midlands & Mountains',
  'Đồng bằng sông Hồng': 'Red River Delta',
  'Bắc Trung Bộ': 'North Central Coast',
  'Nam Trung Bộ & Tây Nguyên': 'South Central Coast & Central Highlands',
  'Đông Nam Bộ': 'Southeast',
  'Đồng bằng sông Cửu Long': 'Mekong River Delta',
};

const REGION_HERITAGE_TITLE_EN_MAP: Record<string, string> = {
  'trung-du-mien-nui-bac-bo': 'Highland Terraces & Ethnic Heritage',
  'dong-bang-song-hong': 'Millennial Capital & Red River Civilization',
  'bac-trung-bo': 'Imperial Capitals, Caves & Sacred Heritage',
  'nam-trung-bo-tay-nguyen': 'Blue Coasts, Cham Towers & Gong Culture',
  'dong-nam-bo': 'Dynamic Metropolis & Tropical Forests',
  'dong-bang-song-cuu-long': 'Floating Markets & Nine-Dragon Waterways',
};

const REGION_DESC_EN_MAP: Record<string, string> = {
  'trung-du-mien-nui-bac-bo':
    'Majestic mountain passes, golden terraced rice fields, cloud-wrapped valleys, and vibrant highland cultures across Northern Vietnam.',
  'dong-bang-song-hong':
    'The cradle of wet-rice civilization with thousand-year-old temples, traditional craft villages, and UNESCO limestone karsts from Hanoi to Ninh Binh and Ha Long.',
  'bac-trung-bo':
    'A heritage corridor linking stone citadels, world-famous cave systems, and the poetic imperial capital of Hue.',
  'nam-trung-bo-tay-nguyen':
    'Where turquoise bays and ancient port towns meet basalt waterfalls, pine plateaus, and UNESCO Central Highlands gong culture.',
  'dong-nam-bo':
    'A vibrant intersection of modern urban heritage, sacred mountain peaks, and lush tropical biosphere reserves.',
  'dong-bang-song-cuu-long':
    'Bustling floating markets, centuries-old brick kilns, lotus wetlands, and tranquil mangrove estuaries of Southern Vietnam.',
};

const SECTOR_EN_MAP: Record<string, string> = {
  'Tất cả': 'All',
  'Resort & Lưu trú': 'Resorts & Stays',
  'Lưu trú & Homestay': 'Homestays & Stays',
  'Làng nghề & Thủ công': 'Crafts & Artisans',
  'Tour & Trải nghiệm': 'Tours & Experiences',
  'Văn hoá & Đặc sản': 'Culture & Specialties',
  'Ẩm thực & Cà phê': 'Dining & Cafes',
  'Cà phê & Nhà hàng': 'Cafe & Restaurant',
  'Khu nghỉ dưỡng sinh thái': 'Eco Resort & Bungalow',
};

const CATEGORY_EN_MAP: Record<string, string> = {
  'for-you': 'Discover',
  'Khám phá': 'Discover',
  'lang-nghe': 'Craft Villages',
  'Làng nghề': 'Craft Villages',
  'am-thuc': 'Cuisine',
  'Ẩm thực': 'Cuisine',
  'di-san': 'Heritage',
  'Di sản': 'Heritage',
  'con-nguoi': 'People',
  'Con người': 'People',
  'trai-nghiem': 'Experiences',
  'Trải nghiệm': 'Experiences',
  'le-hoi': 'Festivals',
  'Lễ hội': 'Festivals',
  'su-kien': 'Featured Events',
  'Sự kiện nổi bật': 'Featured Events',
};

export function localizeRegionName(name: string, _locale?: string): string {
  return name || '';
}

export function localizeRegionHeritageTitle(_slug: string, fallbackVi: string, _locale?: string): string {
  return fallbackVi || '';
}

export function localizeRegionDesc(_slug: string, fallbackVi: string, _locale?: string): string {
  return fallbackVi || '';
}

export function localizeSector(sector: string, _locale?: string): string {
  return sector || '';
}

export function localizeCategoryLabel(catOrLabel: string, _locale?: string): string {
  if (!catOrLabel) return 'Khám phá';
  if (catOrLabel === 'FOR YOU' || catOrLabel === 'for-you') return 'Khám phá';
  return catOrLabel;
}
