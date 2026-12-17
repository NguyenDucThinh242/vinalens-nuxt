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
    throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy bài viết cần xoá.' });
  }
  if (!isAdmin && existing.user_id !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'Bạn không có quyền xoá bài viết này.' });
  }

  const { error } = await client.from('posts').delete().eq('id', id);

  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message || 'Không thể xoá bài viết.' });
  }

  return { ok: true, id };
});
