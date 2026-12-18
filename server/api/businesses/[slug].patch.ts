import { requireAuthenticatedUser } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, userId } = await requireAuthenticatedUser(event);
  const slug = getRouterParam(event, 'slug') || '';

  const { data: biz, error: findErr } = await client
    .from('businesses')
    .select('id, owner_id, status')
    .eq('slug', slug)
    .maybeSingle();

  if (findErr || !biz) {
    throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy doanh nghiệp.' });
  }

  const { data: adminFlag } = await client.rpc('is_admin');
  if (!adminFlag && biz.owner_id !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'Chỉ chủ doanh nghiệp hoặc quản trị viên mới được chỉnh sửa hồ sơ này.' });
  }
  if (!adminFlag && biz.status !== 'approved') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Hồ sơ hợp tác của doanh nghiệp đang chờ Admin duyệt nên chưa thể chỉnh sửa thông tin công khai và bảng giá.',
    });
  }

  const body = await readBody<{
    name?: string;
    sector?: string;
    description?: string;
    logo_url?: string | null;
    cover_url?: string | null;
    gallery?: string[];
    province?: string;
    region?: string;
    address?: string;
    geo_lat?: number | null;
    geo_lng?: number | null;
    nearby_area?: string;
    contact_phone?: string | null;
    contact_email?: string | null;
    website_url?: string | null;
    amenities?: string[];
    status?: 'approved' | 'pending';
    offerings?: Array<{
      name: string;
      description?: string;
      price?: number;
      unit?: string;
      image_url?: string | null;
    }>;
  }>(event);

  const updates: Record<string, any> = { updated_at: new Date().toISOString() };
  if (body?.name !== undefined && body.name.trim()) updates.name = body.name.trim();
  if (body?.sector !== undefined) updates.sector = body.sector.trim();
  if (body?.description !== undefined) updates.description = body.description.trim();
  if (body?.logo_url !== undefined) updates.logo_url = body.logo_url ? body.logo_url.trim() : null;
  if (body?.cover_url !== undefined) updates.cover_url = body.cover_url ? body.cover_url.trim() : null;
  if (Array.isArray(body?.gallery)) updates.gallery = body.gallery.filter(Boolean);
  if (body?.province !== undefined && body.province.trim()) updates.province = body.province.trim();
  if (body?.region !== undefined) updates.region = body.region.trim();
  if (body?.address !== undefined) updates.address = body.address.trim();
  if (body?.geo_lat !== undefined) updates.geo_lat = body.geo_lat === null ? null : Number(body.geo_lat);
  if (body?.geo_lng !== undefined) updates.geo_lng = body.geo_lng === null ? null : Number(body.geo_lng);
  if (body?.nearby_area !== undefined) updates.nearby_area = body.nearby_area.trim();
  if (body?.contact_phone !== undefined) updates.contact_phone = body.contact_phone ? body.contact_phone.trim() : null;
  if (body?.contact_email !== undefined) updates.contact_email = body.contact_email ? body.contact_email.trim() : null;
  if (body?.website_url !== undefined) updates.website_url = body.website_url ? body.website_url.trim() : null;
  if (Array.isArray(body?.amenities)) updates.amenities = body.amenities.map((s) => String(s).trim()).filter(Boolean);
  if (adminFlag && body?.status && ['approved', 'pending'].includes(body.status)) {
    updates.status = body.status;
  }

  const { data: updated, error: upErr } = await client
    .from('businesses')
    .update(updates)
    .eq('id', biz.id)
    .select('*')
    .single();

  if (upErr) {
    throw createError({ statusCode: 400, statusMessage: upErr.message || 'Không thể lưu thay đổi hồ sơ.' });
  }

  if (Array.isArray(body?.offerings)) {
    await client.from('business_offerings').delete().eq('business_id', biz.id);
    const valid = body.offerings
      .filter((o) => o?.name?.trim())
      .map((o, idx) => ({
        business_id: biz.id,
        name: o.name.trim(),
        description: (o.description || '').trim(),
        price: Number(o.price || 0),
        unit: (o.unit || 'gói').trim(),
        image_url: o.image_url ? String(o.image_url).trim() : null,
        sort_order: idx + 1,
      }));
    if (valid.length) {
      const { error: offErr } = await client.from('business_offerings').insert(valid);
      if (offErr) {
        throw createError({ statusCode: 400, statusMessage: offErr.message || 'Không thể lưu danh sách bảng giá tham khảo.' });
      }
    }
  }

  // Đồng bộ tên & ảnh đại diện thương hiệu sang hồ sơ tài khoản chủ SME và các bài đăng gắn với Page
  if (biz.owner_id && !adminFlag) {
    const profPatch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updated?.name) profPatch.display_name = updated.name;
    if (updated?.logo_url || updated?.cover_url) profPatch.avatar_url = updated.logo_url || updated.cover_url;
    await client.from('profiles').update(profPatch).eq('id', biz.owner_id);
  }
  if (updated?.name) {
    await client.from('posts').update({ author_name: updated.name }).eq('business_id', biz.id);
  }

  return { ok: true, business: updated };
});
