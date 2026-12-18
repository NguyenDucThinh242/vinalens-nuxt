import { requireBusinessOrAdmin } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, userId, isAdmin } = await requireBusinessOrAdmin(event);
  const id = Number(getRouterParam(event, 'id'));

  if (!id || Number.isNaN(id)) {
    throw createError({ statusCode: 400, statusMessage: 'Mã bài viết không hợp lệ.' });
  }

  const { data: existing, error: fetchErr } = await client
    .from('posts')
    .select('id, user_id')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr || !existing) {
    throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài viết cần chỉnh sửa.' });
  }
  if (!isAdmin && existing.user_id !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'Bạn không có quyền chỉnh sửa bài viết này.' });
  }

  const body = await readBody<{
    title?: string;
    province?: string;
    region?: string;
    category?: string;
    images?: string[];
    video_url?: string | null;
    image_effect?: string;
    description?: string;
    is_published?: boolean;
    business_id?: number | null;
  }>(event);

  const updates: Record<string, any> = {};

  if (body?.business_id !== undefined) {
    if (body.business_id === null) {
      updates.business_id = null;
    } else {
      const { data: biz } = await client
        .from('businesses')
        .select('id, name, owner_id')
        .eq('id', Number(body.business_id))
        .maybeSingle();
      if (!biz) {
        throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy trang doanh nghiệp.' });
      }
      if (!isAdmin && biz.owner_id !== userId) {
        throw createError({ statusCode: 403, statusMessage: 'Bạn chỉ được gắn bài viết vào trang doanh nghiệp của chính bạn.' });
      }
      updates.business_id = biz.id;
      updates.author_name = biz.name;
    }
  }

  if (body?.title !== undefined) {
    const t = body.title.trim();
    if (!t) throw createError({ statusCode: 400, statusMessage: 'Tiêu đề bài viết không được để trống.' });
    updates.title = t;
  }
  if (body?.province !== undefined) {
    const p = body.province.trim();
    if (!p) throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn tỉnh/thành phố.' });
    updates.province = p;
    updates.location = p;
  }
  if (body?.region !== undefined) {
    const r = body.region.trim();
    if (!r) throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn vùng miền.' });
    updates.region = r;
  }
  if (body?.category !== undefined) {
    const c = body.category.trim();
    if (!c) throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn danh mục.' });
    updates.category = c;
  }
  if (body?.images !== undefined) {
    const imgs = Array.isArray(body.images) ? body.images.map((u) => String(u).trim()).filter(Boolean) : [];
    updates.images = imgs;
    updates.image_url = imgs[0] || '';
  }
  if (body?.video_url !== undefined) {
    updates.video_url = (body.video_url || '').trim() || null;
  }
  if (body?.image_effect !== undefined) {
    updates.image_effect = body.image_effect.trim() || 'none';
  }
  if (body?.description !== undefined) {
    updates.description = body.description.trim();
  }
  if (typeof body?.is_published === 'boolean') {
    updates.is_published = body.is_published;
  }

  const { data, error } = await client.from('posts').update(updates).eq('id', id).select('*').single();

  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message || 'Không thể cập nhật bài viết.' });
  }

  return { ok: true, post: data };
});
