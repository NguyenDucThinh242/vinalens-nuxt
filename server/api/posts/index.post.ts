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
  const { client, user, userId } = await requireBusinessOrAdmin(event);

  const body = await readBody<{
    title?: string;
    province?: string;
    region?: string;
    category?: string;
    images?: string[];
    video_url?: string | null;
    image_effect?: string;
    description?: string;
    business_id?: number | null;
  }>(event);

  const title = (body?.title || '').trim();
  const province = (body?.province || '').trim();
  const region = (body?.region || '').trim();
  const category = (body?.category || 'for-you').trim() || 'for-you';
  const images = Array.isArray(body?.images) ? body.images.map((u) => String(u).trim()).filter(Boolean) : [];
  const videoUrl = (body?.video_url || '').trim() || null;
  const imageEffect = (body?.image_effect || 'none').trim() || 'none';
  const description = (body?.description || '').trim();

  if (!title) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng nhập tiêu đề bài viết.' });
  }
  if (!images.length && !videoUrl) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng tải lên ít nhất 1 đường dẫn ảnh hoặc video ngắn.' });
  }
  if (!province || !region) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn tỉnh/thành phố và vùng miền hợp lệ.' });
  }
  if (!category) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn danh mục hiển thị.' });
  }

  const { data: profile } = await client
    .from('profiles')
    .select('display_name')
    .eq('id', userId)
    .maybeSingle();

  const authorName =
    profile?.display_name ||
    user?.user_metadata?.display_name ||
    user?.email?.split('@')[0] ||
    'Đối tác Doanh nghiệp VINALENS';

  const slug = toSlug(title);
  const insertPayload: Record<string, any> = {
    user_id: userId,
    title,
    slug,
    location: province,
    province,
    region,
    category,
    image_url: images[0] || '',
    images,
    video_url: videoUrl,
    image_effect: imageEffect,
    author_name: authorName,
    description: description || `${title} — ${province}`,
  };

  if (body?.business_id) {
    insertPayload.business_id = Number(body.business_id);
  }

  const { data, error } = await client.from('posts').insert(insertPayload).select('*').single();

  if (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error.message || 'Không thể lưu bài viết vào cơ sở dữ liệu.',
    });
  }

  return { ok: true, post: data };
});
