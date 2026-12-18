import { ATLAS_COORDS } from '~/data/atlasCatalog';
import { VIETNAM_REGIONS, slugifyVi, type ProvinceInfo, type RegionInfo } from '~/data/vietnamRegions';

export interface ResolvedProvinceMatch {
  province: ProvinceInfo;
  region: RegionInfo;
  coord: { x: number; y: number; geo: string };
}

const normalizeText = (input?: string | null) =>
  (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

const ALIAS_TO_SLUG: Record<string, string> = {
  'sai gon': 'tp-ho-chi-minh',
  'saigon': 'tp-ho-chi-minh',
  'hcm': 'tp-ho-chi-minh',
  'tphcm': 'tp-ho-chi-minh',
  'ho chi minh': 'tp-ho-chi-minh',
  'vung tau': 'tp-ho-chi-minh',
  'con dao': 'tp-ho-chi-minh',
  'da lat': 'lam-dong',
  'dalat': 'lam-dong',
  'mui ne': 'lam-dong',
  'phan thiet': 'lam-dong',
  'nha trang': 'khanh-hoa',
  'vinh hy': 'khanh-hoa',
  'hoi an': 'da-nang',
  'quang nam': 'da-nang',
  'ba na': 'da-nang',
  'ha long': 'quang-ninh',
  'yen tu': 'quang-ninh',
  'cat ba': 'hai-phong',
  'lan ha': 'hai-phong',
  'sa pa': 'lao-cai',
  'sapa': 'lao-cai',
  'mu cang chai': 'lao-cai',
  'ha giang': 'tuyen-quang',
  'dong van': 'tuyen-quang',
  'tam coc': 'ninh-binh',
  'trang an': 'ninh-binh',
  'bai dinh': 'ninh-binh',
  'cuc phuong': 'ninh-binh',
  'hang mua': 'ninh-binh',
  'hoa lu': 'ninh-binh',
  'phong nha': 'quang-tri',
  'quang binh': 'quang-tri',
  'moc chau': 'son-la',
  'ta xua': 'son-la',
  'phu quoc': 'an-giang',
  'ben tre': 'vinh-long',
  'mang thit': 'vinh-long',
  'quy nhon': 'gia-lai',
  'ly son': 'quang-ngai',
  'mang den': 'quang-ngai',
  'buon ma thuot': 'dak-lak',
  'phu yen': 'dak-lak',
  'pu luong': 'thanh-hoa',
  'mai chau': 'phu-tho',
  'hoa binh': 'phu-tho',
  'long coc': 'phu-tho',
  'thua thien hue': 'hue',
};

let cachedAll: ResolvedProvinceMatch[] | null = null;

export function getAllCanonicalProvinces(): ResolvedProvinceMatch[] {
  if (cachedAll) return cachedAll;
  const list: ResolvedProvinceMatch[] = [];
  for (const region of VIETNAM_REGIONS) {
    for (const province of region.provinces) {
      list.push({
        province,
        region,
        coord: ATLAS_COORDS[province.slug] || { x: 240, y: 400, geo: '16.00°N, 106.00°E' },
      });
    }
  }
  cachedAll = list;
  return list;
}

export function resolveProvinceFromText(...candidates: Array<string | null | undefined>): ResolvedProvinceMatch | null {
  const all = getAllCanonicalProvinces();
  const bySlug = new Map(all.map((item) => [item.province.slug, item]));

  for (const raw of candidates) {
    if (!raw) continue;
    const norm = normalizeText(raw);
    if (!norm) continue;

    // 1. Exact slug or name match
    const asSlug = slugifyVi(raw);
    if (bySlug.has(asSlug)) return bySlug.get(asSlug)!;

    // 2. Direct province name contained in candidate
    for (const item of all) {
      const pNorm = normalizeText(item.province.name);
      if (pNorm && (norm === pNorm || norm.includes(pNorm))) {
        return item;
      }
    }

    // 3. Well-known landmark / city alias match
    for (const [alias, slug] of Object.entries(ALIAS_TO_SLUG)) {
      if (norm.includes(alias) && bySlug.has(slug)) {
        return bySlug.get(slug)!;
      }
    }
  }

  return null;
}

export function resolvePinProvince(item: {
  location?: string | null;
  region?: string | null;
  title?: string | null;
  name?: string | null;
  allPaStyle?: { nodes?: Array<{ name?: string }> };
}): ResolvedProvinceMatch | null {
  const styleText = item.allPaStyle?.nodes?.[0]?.name || '';
  return resolveProvinceFromText(item.location, styleText, item.title || item.name);
}

export function computeJourneyStats(items: Array<any>) {
  const countsBySlug: Record<string, number> = {};
  const regionSlugSet = new Set<string>();
  const matchedMap = new Map<string, ResolvedProvinceMatch>();

  for (const item of items || []) {
    const match = resolvePinProvince(item);
    if (!match) continue;
    const slug = match.province.slug;
    countsBySlug[slug] = (countsBySlug[slug] || 0) + 1;
    regionSlugSet.add(match.region.slug);
    matchedMap.set(slug, match);
  }

  // Sort North -> South by SVG Y coordinate
  const orderedProvinces = Array.from(matchedMap.values()).sort((a, b) => a.coord.y - b.coord.y);

  return {
    countsBySlug,
    orderedProvinces,
    orderedSlugs: orderedProvinces.map((p) => p.province.slug),
    litProvinceCount: orderedProvinces.length,
    litRegionCount: regionSlugSet.size,
    totalProvinces: 34,
    totalRegions: VIETNAM_REGIONS.length,
  };
}
