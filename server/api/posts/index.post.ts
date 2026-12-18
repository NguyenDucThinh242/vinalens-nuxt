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
  const { client, user, userId, isAdmin } = await requireBusinessOrAdmin(event);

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

  let targetBusiness: { id: number; name: string; owner_id: string | null; status?: string } | null = null;

  if (body?.business_id) {
    const { data: biz } = await client
      .from('businesses')
      .select('id, name, owner_id, status')
      .eq('id', Number(body.business_id))
      .maybeSingle();

    if (!biz) {
      throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy hồ sơ doanh nghiệp gắn với bài viết.' });
    }
    if (!isAdmin && biz.owner_id !== userId) {
      throw createError({ statusCode: 403, statusMessage: 'Bạn chỉ được đăng bài cho trang doanh nghiệp do tài khoản của bạn sở hữu.' });
    }
    if (!isAdmin && biz.status !== 'approved') {
      throw createError({ statusCode: 403, statusMessage: 'Hồ sơ hợp tác của doanh nghiệp đang chờ Admin duyệt nên chưa thể đăng bài công khai.' });
    }
    targetBusiness = biz;
  } else if (!isAdmin) {
    // Tự động gắn vào doanh nghiệp đã duyệt của SME đang đăng nhập
    const { data: ownedBizList } = await client
      .from('businesses')
      .select('id, name, owner_id, status')
      .eq('owner_id', userId)
      .order('id', { ascending: true });
    if (Array.isArray(ownedBizList) && ownedBizList.length >= 1) {
      const approvedBiz = ownedBizList.find((b) => b.status === 'approved');
      if (!approvedBiz) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Hồ sơ hợp tác của bạn đang chờ Admin duyệt nên chưa thể đăng bài công khai.',
        });
      }
      targetBusiness = approvedBiz;
    }
  }

  const authorName =
    targetBusiness?.name ||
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

  if (targetBusiness?.id) {
    insertPayload.business_id = targetBusiness.id;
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
