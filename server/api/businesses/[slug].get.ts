import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server';

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || '';
  if (!slug) {
    throw createError({ statusCode: 400, statusMessage: 'Thiếu đường dẫn doanh nghiệp.' });
  }

  const client = await serverSupabaseClient<any>(event);
  let viewerId: string | null = null;
  let viewerIsAdmin = false;

  try {
    const u = await serverSupabaseUser(event);
    viewerId = (u as any)?.id || (u as any)?.sub || null;
    if (viewerId) {
      const { data: adminFlag } = await client.rpc('is_admin');
      viewerIsAdmin = Boolean(adminFlag);
    }
  } catch {}

  const { data: business, error } = await client
    .from('businesses')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !business) {
    throw createError({ statusCode: 404, statusMessage: 'Chưa tìm thấy hồ sơ doanh nghiệp này.' });
  }

  const isOwner = Boolean(viewerId && business.owner_id === viewerId);
  if (business.status !== 'approved' && !isOwner && !viewerIsAdmin) {
    throw createError({ statusCode: 404, statusMessage: 'Hồ sơ doanh nghiệp đang chờ duyệt.' });
  }

  const isApprovedOwner = Boolean(isOwner && business.status === 'approved');
  const isPendingOwner = Boolean(isOwner && business.status !== 'approved');

  const [{ data: offerings }, { data: reviews }, { data: linkedPosts }] = await Promise.all([
    client
      .from('business_offerings')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    client
      .from('business_reviews')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false }),
    client
      .from('posts')
      .select('*')
      .eq('business_id', business.id)
      .order('id', { ascending: false }),
  ]);

  const reviewList = reviews || [];
  const ratingCount = reviewList.length;
  const ratingAvg =
    ratingCount > 0
      ? Number((reviewList.reduce((acc: number, r: any) => acc + Number(r.rating || 0), 0) / ratingCount).toFixed(1))
      : null;

  const visiblePosts = (linkedPosts || []).filter(
    (p: any) => p.is_published !== false || isOwner || viewerIsAdmin
  );

  return {
    business,
    offerings: offerings || [],
    reviews: reviewList,
    posts: visiblePosts,
    ratingAvg,
    ratingCount,
    isOwner,
    isPendingOwner,
    viewerIsAdmin,
    canManage: isApprovedOwner || viewerIsAdmin,
  };
});
