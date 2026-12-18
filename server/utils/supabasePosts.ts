import type { H3Event } from 'h3';
import { serverSupabaseClient } from '#supabase/server';
import { getVinaPosts, getVinaPostBySlugOrId, type VinaPost } from '~~/server/utils/vinalensData';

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

const TOPIC_KEYWORDS: Record<string, string[]> = {
  'lang-nghe': ['lang', 'gom', 'nghe', 'det', 'tranh', 'non', 'lua', 'chieu', 'banh', 'thu cong', 'dong ho', 'mang thit'],
  'am-thuc': ['am-thuc', 'am thuc', 'pho', 'bun', 'banh', 'mi quang', 'cao lau', 'com tam', 'hu tieu', 'xoi ngu sac', 'trau gac bep', 'dac san'],
  'di-san': ['di san', 'dinh', 'chua', 'co do', 'thanh', 'thap', 'den', 'my son', 'trang an', 'ha long', 'hoi an', 'kinh thanh'],
  'con-nguoi': ['con nguoi', 'cho noi', 'lang chai', 'ganh', 'ban lang', 'nghe nhan', 'nong dan', 'du khach', 'cho tinh'],
  'trai-nghiem': ['thac', 'deo', 'bien', 'hang', 'cheo', 'du luon', 'san may', 'vuon quoc gia', 'nui', 'dao', 'cam trai'],
  'le-hoi': ['le hoi', 'su-kien', 'festival', 'hoi xuan', 'dua ghe', 'cong chieng', 'hoi hoa', 'mua lan'],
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
  '/images/ha-giang.svg': '/images/atlas/tuyen-quang-01.jpg',
  '/images/hoi-an.svg': '/images/atlas/da-nang-01.jpg',
  '/images/mu-cang-chai.svg': '/images/atlas/lao-cai-01.jpg',
  '/images/hue.svg': '/images/atlas/hue-01.jpg',
  '/images/da-nang.svg': '/images/atlas/da-nang-04.jpg',
  '/images/cho-noi.svg': '/images/atlas/can-tho-01.jpg',
  '/images/tay-nguyen.svg': '/images/atlas/dak-lak-01.jpg',
  '/images/ha-long.svg': '/images/atlas/quang-ninh-01.jpg',
  '/images/da-lat.svg': '/images/atlas/lam-dong-01.jpg',
  '/images/phu-quoc.svg': '/images/atlas/an-giang-02.jpg',
};

function resolveRealImage(url: string, provinceOrLocation: string): string {
  if (!url || (url.startsWith('/images/') && url.endsWith('.svg'))) {
    if (url && LEGACY_SVG_MAP[url]) return LEGACY_SVG_MAP[url]!;
    const slug = normalizeVi(provinceOrLocation).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return slug ? `/images/atlas/${slug}-01.jpg` : '/images/atlas/ha-noi-01.jpg';
  }
  return url;
}

function mapDbPost(row: any): VinaPost & {
  images: string[];
  videoUrl?: string | null;
  imageEffect: string;
  province: string;
  userId: string | null;
  credit?: string | null;
  sourceUrl?: string | null;
  license?: string | null;
  businessId?: number | null;
  businessSlug?: string | null;
  businessName?: string | null;
  businessLogo?: string | null;
  businessProvince?: string | null;
} {
  const categoryLabel = CATEGORY_LABELS[row.category] || 'Khám phá';
  const provinceName = row.province || row.location || '';
  const rawImages = (Array.isArray(row.images) && row.images.length > 0 ? row.images : [row.image_url]).filter(Boolean);
  const hasVideo = Boolean(row.video_url);
  const images = rawImages.length
    ? rawImages.map((u: string) => resolveRealImage(u, provinceName))
    : hasVideo
      ? []
      : [resolveRealImage('', provinceName)];
  const galleryNodes = images.map((url: string) => ({ sourceUrl: url }));
  const biz = row.businesses && row.businesses.status === 'approved' ? row.businesses : null;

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
    image: { sourceUrl: images[0] || '' },
    images,
    videoUrl: row.video_url || null,
    imageEffect: row.image_effect || 'none',
    userId: row.user_id || null,
    credit: row.credit || null,
    sourceUrl: row.source_url || null,
    license: row.license || null,
    businessId: row.business_id || null,
    businessSlug: biz?.slug || null,
    businessName: biz?.name || null,
    businessLogo: biz?.logo_url || null,
    businessProvince: biz?.province || null,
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
    let { data, error } = await client
      .from('posts')
      .select('*, businesses(id, name, slug, logo_url, province, status)')
      .order('id', { ascending: false });

    // Nếu DB chưa chạy migration Phase 5 (chưa có bảng businesses/cột business_id), truy vấn lại posts đơn thuần
    if (error) {
      const retry = await client.from('posts').select('*').order('id', { ascending: false });
      data = retry.data;
      error = retry.error;
    }

    const fallbackList = getVinaPosts().map((p) => ({
      ...p,
      images: p.images && p.images.length > 0 ? p.images : [p.image.sourceUrl],
      imageEffect: 'none',
      province: p.province || p.location,
      userId: null,
    }));

    const cleanDbRows =
      !error && Array.isArray(data)
        ? data.filter(
            (row: any) =>
              row.is_published !== false &&
              !(row.user_id == null && typeof row.image_url === 'string' && row.image_url.endsWith('.svg'))
          )
        : null;

    // Khi truy vấn DB thành công, dùng trực tiếp dữ liệu DB (không tự chèn/nhân bản thêm ảnh nháp).
    // Chỉ dùng fallback local khi chưa cấu hình quyền truy cập/chưa kết nối DB.
    const baseList = cleanDbRows !== null ? cleanDbRows.map(mapDbPost) : fallbackList;

    const q = normalizeVi(params?.search || '');
    const rawCat = normalizeVi(params?.category || '');
    // Mọi danh mục con (Làng nghề, Ẩm thực, Di sản, Con người, Trải nghiệm, Lễ hội...) đều là con của "Dành cho bạn"
    const isParentForYou = ['for-you', 'for you', 'danh-cho-ban', 'danh cho ban', 'kham-pha', 'kham pha', 'all', 'tat-ca', 'tat ca'].includes(rawCat);
    const cat = isParentForYou ? '' : rawCat;
    const prov = normalizeVi(params?.province || '');
    const field = (params?.field || 'DATE').toUpperCase();
    const order = (params?.order || 'DESC').toUpperCase();

    const isTopicTab = Boolean(cat && TOPIC_KEYWORDS[cat]);

    let filtered = baseList.filter((p) => {
      let matchCat = true;
      if (cat && isTopicTab) {
        if (p.category === cat) {
          matchCat = true;
        } else if (cat !== 'am-thuc' && p.category === 'for-you') {
          const hay = normalizeVi(`${p.title} ${p.desc} ${p.categoryLabel}`);
          const keys = TOPIC_KEYWORDS[cat] || [];
          matchCat = keys.some((k) => hay.includes(k));
        } else {
          matchCat = false;
        }
      } else if (cat) {
        matchCat =
          normalizeVi(p.category) === cat ||
          normalizeVi(p.categoryLabel) === cat ||
          normalizeVi(p.region).includes(cat) ||
          cat.includes(normalizeVi(p.region));
      }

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
      // Khi đang ở tab FOR YOU mặc định (không filter category/search/province),
      // xen kẽ đều các chủ đề (Di sản, Làng nghề, Lễ hội, Trải nghiệm, Con người, Ẩm thực)
      // để tránh 12 bài ẩm thực mới nhất chiếm toàn bộ hàng đầu.
      if (!cat && !prov && !q && order === 'DESC' && filtered.length > 6) {
        const userPosts = filtered.filter((p) => p.userId != null);
        const editorialPosts = filtered.filter((p) => p.userId == null);
        const buckets = new Map<string, typeof editorialPosts>();
        for (const post of editorialPosts) {
          const key = post.category || 'other';
          if (!buckets.has(key)) buckets.set(key, []);
          buckets.get(key)!.push(post);
        }
        // Đặt thứ tự ưu tiên danh mục xuất hiện đầu tiên: Di sản -> Làng nghề -> Trải nghiệm -> Lễ hội -> Con người -> Ẩm thực
        const priorityOrder = ['di-san', 'lang-nghe', 'trai-nghiem', 'le-hoi', 'con-nguoi', 'am-thuc'];
        const orderedKeys = [
          ...priorityOrder.filter((k) => buckets.has(k)),
          ...Array.from(buckets.keys()).filter((k) => !priorityOrder.includes(k)),
        ];
        const interleaved: typeof editorialPosts = [];
        let remaining = editorialPosts.length;
        while (remaining > 0) {
          for (const key of orderedKeys) {
            const arr = buckets.get(key);
            if (arr && arr.length > 0) {
              interleaved.push(arr.shift()!);
              remaining--;
            }
          }
        }
        filtered = [...userPosts, ...interleaved];
      }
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
      .slice(0, 26);

    return {
      ...found,
      related: { nodes: related },
    };
  } catch {
    return getVinaPostBySlugOrId(slug, sku);
  }
}
