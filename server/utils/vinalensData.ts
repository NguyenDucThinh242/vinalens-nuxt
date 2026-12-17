import postsRaw from '~~/server/data/posts.json';

export interface VinaPostRaw {
  id: number;
  slug?: string;
  title: string;
  location: string;
  province?: string;
  region: string;
  category: string;
  image: string;
  images?: string[];
  author: string;
  desc: string;
  credit?: string;
  source_url?: string;
  license?: string;
}

export interface VinaPost {
  databaseId: number;
  id: number;
  slug: string;
  sku: string;
  name: string;
  title: string;
  location: string;
  province?: string;
  region: string;
  category: string;
  categoryLabel: string;
  image: { sourceUrl: string };
  images?: string[];
  imageEffect?: string;
  userId?: string | null;
  credit?: string | null;
  sourceUrl?: string | null;
  license?: string | null;
  galleryImages: { nodes: Array<{ sourceUrl: string }> };
  author: string;
  desc: string;
  description: string;
  allPaStyle: { nodes: Array<{ name: string }> };
  related?: { nodes: VinaPost[] };
}

const CATEGORY_LABELS: Record<string, string> = {
  'for-you': 'Khám phá',
  'am-thuc': 'Ẩm thực',
  'su-kien': 'Sự kiện nổi bật',
  'lang-nghe': 'Làng nghề',
  'di-san': 'Di sản',
  'con-nguoi': 'Con người',
  'trai-nghiem': 'Trải nghiệm',
  'le-hoi': 'Lễ hội',
};

function toSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeImageUrl(img: string): string {
  return img.startsWith('/') ? img : `/${img}`;
}

const allPosts: VinaPost[] = (postsRaw as VinaPostRaw[]).map((item) => {
  const imgUrl = normalizeImageUrl(item.image);
  const imgs = Array.isArray(item.images) && item.images.length > 0 ? item.images.map(normalizeImageUrl) : [imgUrl];
  const categoryLabel = CATEGORY_LABELS[item.category] || 'Khám phá';
  const slug = item.slug || toSlug(item.title);
  return {
    databaseId: item.id,
    id: item.id,
    slug,
    sku: `VL${item.id}`,
    name: item.title,
    title: item.title,
    location: item.location,
    province: item.province || item.location,
    region: item.region,
    category: item.category,
    categoryLabel,
    image: { sourceUrl: imgs[0] || imgUrl },
    images: imgs,
    imageEffect: 'none',
    userId: null,
    credit: item.credit || null,
    sourceUrl: item.source_url || null,
    license: item.license || null,
    galleryImages: { nodes: imgs.map((sourceUrl) => ({ sourceUrl })) },
    author: item.author,
    desc: item.desc,
    description: `<p>${item.desc}</p>`,
    allPaStyle: { nodes: [{ name: `${item.location} · ${item.region}` }] },
  };
});

export function getVinaPosts(params?: {
  search?: string;
  category?: string;
  order?: string;
  field?: string;
}) {
  const q = (params?.search || '').trim().toLowerCase();
  const cat = (params?.category || '').trim();
  const field = (params?.field || 'DATE').toUpperCase();
  const order = (params?.order || 'DESC').toUpperCase();

  let list = allPosts.filter((p) => {
    const matchCat =
      !cat ||
      p.category === cat ||
      p.categoryLabel.toLowerCase() === cat.toLowerCase() ||
      p.region.toLowerCase() === cat.toLowerCase();

    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.region.toLowerCase().includes(q) ||
      p.desc.toLowerCase().includes(q) ||
      p.categoryLabel.toLowerCase().includes(q);

    return matchCat && matchSearch;
  });

  if (field === 'TITLE') {
    list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
  } else if (field === 'REGION') {
    list = [...list].sort((a, b) => a.region.localeCompare(b.region, 'vi'));
  } else {
    list = [...list].sort((a, b) => (order === 'ASC' ? a.id - b.id : b.id - a.id));
  }

  return list;
}

export function getVinaPostBySlugOrId(slug?: string, sku?: string): VinaPost | null {
  const normalizedSku = (sku || '').toUpperCase();
  const found =
    allPosts.find(
      (p) =>
        (normalizedSku && p.sku.toUpperCase() === normalizedSku) ||
        (slug && p.slug === slug) ||
        (slug && String(p.id) === slug)
    ) || null;

  if (!found) return null;

  const related = allPosts
    .filter((p) => p.id !== found.id)
    .sort((a, b) => {
      const aScore = (a.region === found.region ? 2 : 0) + (a.category === found.category ? 1 : 0);
      const bScore = (b.region === found.region ? 2 : 0) + (b.category === found.category ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 5);

  return {
    ...found,
    related: { nodes: related },
  };
}

export function getVinaCategories() {
  const topics = [
    { id: 'cat-am-thuc', name: 'Ẩm thực', slug: 'am-thuc', image: { sourceUrl: '/images/cuisine/dong-bang-song-hong-01.jpg' } },
    { id: 'cat-su-kien', name: 'Sự kiện nổi bật', slug: 'le-hoi', image: { sourceUrl: '/images/atlas/da-nang-04.jpg' } },
    { id: 'cat-for-you', name: 'Khám phá', slug: 'for-you', image: { sourceUrl: '/images/atlas/tuyen-quang-01.jpg' } },
  ];

  const regionImages: Record<string, string> = {
    'Trung du & Miền núi Bắc Bộ': '/images/atlas/lao-cai-01.jpg',
    'Đồng bằng sông Hồng': '/images/atlas/ha-noi-01.jpg',
    'Bắc Trung Bộ': '/images/atlas/quang-tri-01.jpg',
    'Nam Trung Bộ': '/images/atlas/da-nang-01.jpg',
    'Tây Nguyên': '/images/atlas/lam-dong-01.jpg',
    'Đồng bằng sông Cửu Long': '/images/atlas/can-tho-01.jpg',
  };

  const regions = Object.entries(regionImages).map(([name, sourceUrl], idx) => ({
    id: `reg-${idx + 1}`,
    name,
    slug: toSlug(name),
    image: { sourceUrl },
  }));

  return [...topics, ...regions].map((item) => {
    const matching = getVinaPosts({ category: item.name });
    return {
      ...item,
      products: { nodes: matching },
      children: { nodes: [item] },
    };
  });
}
