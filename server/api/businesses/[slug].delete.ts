import { requireAuthenticatedUser } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, userId } = await requireAuthenticatedUser(event);
  const slug = getRouterParam(event, 'slug') || '';

  const { data: biz, error: findErr } = await client
    .from('businesses')
    .select('id, owner_id, name')
    .eq('slug', slug)
    .maybeSingle();

  if (findErr || !biz) {
    throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy Page doanh nghiệp cần xoá.' });
  }

  const { data: adminFlag } = await client.rpc('is_admin');
  if (!adminFlag && biz.owner_id !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'Chỉ Quản trị viên hoặc chủ sở hữu mới có quyền xoá Page doanh nghiệp này.' });
  }

  const { error } = await client.from('businesses').delete().eq('id', biz.id);
  if (error) {
    throw createError({ statusCode: 400, statusMessage: error.message || 'Không thể xoá Page doanh nghiệp.' });
  }

  return { ok: true, id: biz.id, name: biz.name };
});
