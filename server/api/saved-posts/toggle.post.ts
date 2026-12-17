import { requireAuthenticatedUser } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, userId } = await requireAuthenticatedUser(event);
  const body = await readBody<{
    postId?: number;
    slug?: string;
    imageUrl?: string;
    title?: string;
    action?: 'save' | 'unsave' | 'toggle';
  }>(event);

  let targetPostId = Number(body?.postId);
  if (!targetPostId || Number.isNaN(targetPostId)) {
    throw createError({ statusCode: 400, statusMessage: 'Mã bài đăng không hợp lệ.' });
  }

  // Kiểm tra bài viết có tồn tại ở bảng public.posts không; nếu khác ID (do seed cũ/fallback), đối chiếu lại bằng slug hoặc image_url
  const { data: directPost } = await client
    .from('posts')
    .select('id')
    .eq('id', targetPostId)
    .maybeSingle();

  if (!directPost) {
    let resolvedId: number | null = null;
    if (body?.slug) {
      const { data: bySlug } = await client
        .from('posts')
        .select('id')
        .eq('slug', body.slug)
        .maybeSingle();
      if (bySlug?.id) resolvedId = bySlug.id;
    }
    if (!resolvedId && body?.imageUrl) {
      const { data: byImg } = await client
        .from('posts')
        .select('id')
        .eq('image_url', body.imageUrl)
        .limit(1)
        .maybeSingle();
      if (byImg?.id) resolvedId = byImg.id;
    }
    if (!resolvedId && body?.title) {
      const { data: byTitle } = await client
        .from('posts')
        .select('id')
        .eq('title', body.title)
        .limit(1)
        .maybeSingle();
      if (byTitle?.id) resolvedId = byTitle.id;
    }

    if (!resolvedId) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Bài viết chưa được đồng bộ vào cơ sở dữ liệu Supabase (cần chạy migration & seed posts trước).',
      });
    }
    targetPostId = resolvedId;
  }

  const { data: existing, error: existErr } = await client
    .from('saved_pins')
    .select('id')
    .eq('user_id', userId)
    .eq('post_id', targetPostId)
    .maybeSingle();

  if (existErr) {
    throw createError({
      statusCode: 403,
      statusMessage: existErr.message || 'Không thể truy cập bảng saved_pins (hãy chạy file migration SQL Phase 3).',
    });
  }

  const shouldRemove = body?.action === 'unsave' || (body?.action !== 'save' && Boolean(existing));

  if (shouldRemove) {
    const { error: delErr } = await client
      .from('saved_pins')
      .delete()
      .eq('user_id', userId)
      .eq('post_id', targetPostId);

    if (delErr) {
      throw createError({ statusCode: 400, statusMessage: delErr.message || 'Không thể bỏ lưu bài viết.' });
    }
    return { ok: true, saved: false, postId: targetPostId };
  }

  if (!existing) {
    const { error: insErr } = await client
      .from('saved_pins')
      .upsert({ user_id: userId, post_id: targetPostId }, { onConflict: 'user_id,post_id' });

    if (insErr) {
      throw createError({ statusCode: 400, statusMessage: insErr.message || 'Không thể lưu bài viết.' });
    }
  }

  return { ok: true, saved: true, postId: targetPostId };
});
