import type { H3Event } from 'h3';
import { serverSupabaseClient } from '#supabase/server';
import { getVinaPosts, getVinaPostBySlugOrId, type VinaPost } from '~~/server/utils/vinalensData';

const CATEGORY_LABELS: Record<string, string> = {
  'for-you': 'Khám phá',
  'van-hoa': 'Bản tin văn hoá',
  'su-kien': 'Sự kiện nổi bật',
};

function normalizeVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const LEGACY_SVG_MAP: Record<string, string> = {
  '/images/ha-giang.svg': '/images/provinces/tuyen-quang-02.jpg',
  '/images/hoi-an.svg': '/images/provinces/da-nang-02.jpg',
  '/images/mu-cang-chai.svg': '/images/provinces/lao-cai-01.jpg',
  '/images/hue.svg': '/images/provinces/hue-01.jpg',
  '/images/da-nang.svg': '/images/provinces/da-nang-01.jpg',
  '/images/cho-noi.svg': '/images/provinces/can-tho-01.jpg',
  '/images/tay-nguyen.svg': '/images/provinces/dak-lak-02.jpg',
  '/images/ha-long.svg': '/images/provinces/quang-ninh-01.jpg',
  '/images/da-lat.svg': '/images/provinces/lam-dong-01.jpg',
  '/images/phu-quoc.svg': '/images/provinces/an-giang-01.jpg',
};

function resolveRealImage(url: string, provinceOrLocation: string): string {
  if (!url || (url.startsWith('/images/') && url.endsWith('.svg'))) {
    if (url && LEGACY_SVG_MAP[url]) return LEGACY_SVG_MAP[url]!;
    const slug = normalizeVi(provinceOrLocation).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return slug ? `/images/provinces/${slug}-01.jpg` : '/images/provinces/ha-noi-01.jpg';
  }
  return url;
}

function mapDbPost(row: any): VinaPost & {
  images: string[];
  imageEffect: string;
  province: string;
  userId: string | null;
} {
  const categoryLabel = CATEGORY_LABELS[row.category] || 'Khám phá';
  const provinceName = row.province || row.location || '';
  const rawImages = Array.isArray(row.images) && row.images.length > 0 ? row.images : [row.image_url];
  const images = rawImages.filter(Boolean).map((u: string) => resolveRealImage(u, provinceName));
  const galleryNodes = images.map((url: string) => ({ sourceUrl: url }));

  return {
    databaseId: row.id,
    id: row.id,
    slug: row.slug,
    sku: `VL${row.id}`,
    name: row.title,
    title: row.title,
    location: row.location,
    province: provinceName,
    region: row.region,
    category: row.category,
    categoryLabel,
    image: { sourceUrl: images[0] || resolveRealImage(row.image_url, provinceName) },
    images,
    imageEffect: row.image_effect || 'none',
    userId: row.user_id || null,
    galleryImages: { nodes: galleryNodes },
    author: row.author_name,
    desc: row.description,
    description: `<p>${row.description}</p>`,
    allPaStyle: { nodes: [{ name: `${row.location} · ${row.region}` }] },
  };
}

export async function fetchVinaPostsFromDb(
  event: H3Event,
  params?: { search?: string; category?: string; province?: string; order?: string; field?: string }
) {
  try {
    const client = await serverSupabaseClient(event);
    const { data, error } = await client
      .from('posts')
      .select('*')
      .order('id', { ascending: false });

    const fallbackList = getVinaPosts().map((p) => ({
      ...p,
      images: p.images && p.images.length > 0 ? p.images : [p.image.sourceUrl],
      imageEffect: 'none',
      province: p.province || p.location,
      userId: null,
    }));

    const cleanDbRows =
      !error && data && data.length > 0
        ? data.filter(
            (row: any) =>
              !(row.user_id == null && typeof row.image_url === 'string' && row.image_url.endsWith('.svg'))
          )
        : [];

    let baseList = cleanDbRows.length > 0 ? cleanDbRows.map(mapDbPost) : fallbackList;

    // Nếu Supabase chưa nạp đủ 34 tỉnh/thành, tự bổ sung thêm các tỉnh còn thiếu từ bộ ảnh thật
    if (baseList.length < 34) {
      const existingProvs = new Set(baseList.map((p) => normalizeVi(p.province || p.location)));
      const extras = fallbackList.filter((p) => !existingProvs.has(normalizeVi(p.province || p.location)));
      baseList = [...baseList, ...extras];
    }

    const q = normalizeVi(params?.search || '');
    const cat = normalizeVi(params?.category || '');
    const prov = normalizeVi(params?.province || '');
    const field = (params?.field || 'DATE').toUpperCase();
    const order = (params?.order || 'DESC').toUpperCase();

    let filtered = baseList.filter((p) => {
      const matchCat =
        !cat ||
        normalizeVi(p.category) === cat ||
        normalizeVi(p.categoryLabel) === cat ||
        normalizeVi(p.region).includes(cat) ||
        cat.includes(normalizeVi(p.region));

      const matchProv =
        !prov ||
        normalizeVi(p.province || '').includes(prov) ||
        normalizeVi(p.location).includes(prov) ||
        normalizeVi(p.title).includes(prov);

      const matchSearch =
        !q ||
        normalizeVi(p.title).includes(q) ||
        normalizeVi(p.location).includes(q) ||
        normalizeVi(p.province || '').includes(q) ||
        normalizeVi(p.region).includes(q) ||
        normalizeVi(p.desc).includes(q) ||
        normalizeVi(p.categoryLabel).includes(q);

      return matchCat && matchProv && matchSearch;
    });

    if (field === 'TITLE') {
      filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    } else if (field === 'REGION') {
      filtered = [...filtered].sort((a, b) => a.region.localeCompare(b.region, 'vi'));
    } else if (field === 'RANDOM') {
      filtered = [...filtered];
      for (let i = filtered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filtered[i], filtered[j]] = [filtered[j]!, filtered[i]!];
      }
    } else {
      filtered = [...filtered].sort((a, b) => (order === 'ASC' ? a.id - b.id : b.id - a.id));
    }

    return filtered;
  } catch {
    return getVinaPosts(params).map((p) => ({
      ...p,
      images: [p.image.sourceUrl],
      imageEffect: 'none',
      province: p.location,
      userId: null,
    }));
  }
}

export async function fetchVinaPostDetailFromDb(event: H3Event, slug?: string, sku?: string) {
  try {
    const posts = await fetchVinaPostsFromDb(event);
    const normalizedSku = (sku || '').toUpperCase();
    const found =
      posts.find(
        (p) =>
          (normalizedSku && p.sku.toUpperCase() === normalizedSku) ||
          (slug && p.slug === slug) ||
          (slug && String(p.id) === slug)
      ) || null;

    if (!found) return null;

    const related = posts
      .filter((p) => p.id !== found.id)
      .sort((a, b) => {
        const aScore = (a.region === found.region ? 2 : 0) + (a.category === found.category ? 1 : 0);
        const bScore = (b.region === found.region ? 2 : 0) + (b.category === found.category ? 1 : 0);
        return bScore - aScore;
      })
      .slice(0, 6);

    return {
      ...found,
      related: { nodes: related },
    };
  } catch {
    return getVinaPostBySlugOrId(slug, sku);
  }
}
