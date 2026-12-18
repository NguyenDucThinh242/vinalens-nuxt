import { requireBusinessOrAdmin } from '~~/server/utils/authRole';

const toSlug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') +
  '-' +
  Date.now().toString().slice(-4);

export default defineEventHandler(async (event) => {
  const { client, userId, isAdmin } = await requireBusinessOrAdmin(event);

  const body = await readBody<{
    name?: string;
    sector?: string;
    province?: string;
    region?: string;
    address?: string;
    nearby_area?: string;
    description?: string;
    logo_url?: string;
    cover_url?: string;
    gallery?: string[];
    contact_phone?: string;
    contact_email?: string;
    website_url?: string;
    amenities?: string[];
    owner_id?: string | null;
    offerings?: Array<{
      name: string;
      description?: string;
      price?: number;
      unit?: string;
      image_url?: string;
    }>;
  }>(event);

  const name = (body?.name || '').trim();
  const province = (body?.province || '').trim();
  const region = (body?.region || '').trim();

  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng nhập tên doanh nghiệp.' });
  }
  if (!province) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn tỉnh/thành phố hoạt động.' });
  }

  const slug = toSlug(name);
  const resolvedOwnerId = isAdmin
    ? body?.owner_id !== undefined
      ? body.owner_id || null
      : null
    : userId;

  const { data: biz, error } = await client
    .from('businesses')
    .insert({
      owner_id: resolvedOwnerId,
      name,
      slug,
      sector: (body?.sector || 'Resort & Lưu trú').trim(),
      province,
      region,
      address: (body?.address || '').trim(),
      nearby_area: (body?.nearby_area || '').trim(),
      description: (body?.description || '').trim(),
      logo_url: (body?.logo_url || '').trim() || null,
      cover_url: (body?.cover_url || '').trim() || null,
      gallery: Array.isArray(body?.gallery) ? body.gallery.filter(Boolean) : [],
      contact_phone: (body?.contact_phone || '').trim() || null,
      contact_email: (body?.contact_email || '').trim() || null,
      website_url: (body?.website_url || '').trim() || null,
      amenities: Array.isArray(body?.amenities) ? body.amenities.filter(Boolean) : [],
      status: isAdmin ? 'approved' : 'pending',
    })
    .select('*')
    .single();

  if (error || !biz) {
    throw createError({
      statusCode: 400,
      statusMessage: error?.message || 'Không thể tạo hồ sơ doanh nghiệp lúc này.',
    });
  }

  if (Array.isArray(body?.offerings) && body.offerings.length) {
    const validOffers = body.offerings
      .filter((o) => o?.name?.trim())
      .map((o, idx) => ({
        business_id: biz.id,
        name: o.name.trim(),
        description: (o.description || '').trim(),
        price: Number(o.price || 0),
        unit: (o.unit || 'gói').trim(),
        image_url: (o.image_url || '').trim() || null,
        sort_order: idx + 1,
      }));
    if (validOffers.length) {
      await client.from('business_offerings').insert(validOffers);
    }
  }

  return { ok: true, business: biz };
});
