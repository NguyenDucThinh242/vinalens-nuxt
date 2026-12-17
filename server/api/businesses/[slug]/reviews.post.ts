import { requireAuthenticatedUser } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, user, userId } = await requireAuthenticatedUser(event);
  const slug = getRouterParam(event, 'slug') || '';

  const { data: biz, error: findErr } = await client
    .from('businesses')
    .select('id, status')
    .eq('slug', slug)
    .maybeSingle();

  if (findErr || !biz || biz.status !== 'approved') {
    throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy doanh nghiệp đã duyệt để đánh giá.' });
  }

  const body = await readBody<{ rating?: number; comment?: string }>(event);
  const rating = Math.round(Number(body?.rating || 0));
  const comment = (body?.comment || '').trim();

  if (rating < 1 || rating > 5) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng chọn số sao từ 1 đến 5.' });
  }
  if (!comment) {
    throw createError({ statusCode: 400, statusMessage: 'Vui lòng nhập nhận xét của bạn.' });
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
    'Khách du lịch VINALENS';

  const { data: review, error: insErr } = await client
    .from('business_reviews')
    .insert({
      business_id: biz.id,
      user_id: userId,
      author_name: authorName,
      rating,
      comment,
    })
    .select('*')
    .single();

  if (insErr) {
    throw createError({ statusCode: 400, statusMessage: insErr.message || 'Không thể gửi đánh giá lúc này.' });
  }

  return { ok: true, review };
});
