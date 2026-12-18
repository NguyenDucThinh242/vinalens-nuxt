import { requireAuthenticatedUser } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, userId } = await requireAuthenticatedUser(event);
  const query = getQuery(event) as { id?: string };
  const reviewId = Number(query.id);

  if (!reviewId || Number.isNaN(reviewId)) {
    throw createError({ statusCode: 400, statusMessage: 'Mã đánh giá không hợp lệ.' });
  }

  const { data: rev, error: findErr } = await client
    .from('business_reviews')
    .select('id, user_id')
    .eq('id', reviewId)
    .maybeSingle();

  if (findErr || !rev) {
    throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy đánh giá cần xoá.' });
  }

  const { data: adminFlag } = await client.rpc('is_admin');
  if (!adminFlag && rev.user_id !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'Chỉ Quản trị viên hoặc người viết mới được xoá đánh giá này.' });
  }

  const { error } = await client.from('business_reviews').delete().eq('id', reviewId);
  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message || 'Không thể xoá đánh giá.' });
  }

  return { ok: true, id: reviewId };
});
