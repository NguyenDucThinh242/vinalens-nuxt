import { requireBusinessOrAdmin } from '~~/server/utils/authRole';

export default defineEventHandler(async (event) => {
  const { client, userId, isAdmin } = await requireBusinessOrAdmin(event);
  const query = getQuery(event) as { slug?: string; id?: string };

  let bizQuery = client.from('businesses').select('*').order('id', { ascending: true });
  if (!isAdmin) {
    bizQuery = bizQuery.eq('owner_id', userId);
  }

  const { data: myBusinesses, error: listErr } = await bizQuery;
  if (listErr || !Array.isArray(myBusinesses) || !myBusinesses.length) {
    return {
      businesses: [],
      activeBusiness: null,
      offerings: [],
      posts: [],
      reviews: [],
      stats: null,
    };
  }

  let active = myBusinesses[0];
  if (query.slug) {
    const bySlug = myBusinesses.find((b: any) => b.slug === query.slug);
    if (bySlug) active = bySlug;
  } else if (query.id) {
    const byId = myBusinesses.find((b: any) => Number(b.id) === Number(query.id));
    if (byId) active = byId;
  }

  const [{ data: offerings }, { data: reviews }, { data: posts }, { data: dailyRows }] = await Promise.all([
    client
      .from('business_offerings')
      .select('*')
      .eq('business_id', active.id)
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    client
      .from('business_reviews')
      .select('*')
      .eq('business_id', active.id)
      .order('created_at', { ascending: false }),
    client
      .from('posts')
      .select('*')
      .eq('business_id', active.id)
      .order('id', { ascending: false }),
    client
      .from('business_daily_views')
      .select('view_date, views')
      .eq('business_id', active.id)
      .order('view_date', { ascending: false })
      .limit(14),
  ]);

  const postList = posts || [];
  const postIds = postList.map((p: any) => Number(p.id));
  const saveCountMap: Record<number, number> = {};
  let totalSaves = 0;

  if (postIds.length) {
    const { data: saves } = await client
      .from('saved_pins')
      .select('post_id')
      .in('post_id', postIds);
    for (const s of saves || []) {
      const pid = Number(s.post_id);
      saveCountMap[pid] = (saveCountMap[pid] || 0) + 1;
      totalSaves++;
    }
  }

  const enrichedPosts = postList.map((p: any) => ({
    ...p,
    saveCount: saveCountMap[Number(p.id)] || 0,
  }));

  // Xây dựng mảng 7 ngày liên tiếp gần nhất (tính tới hôm nay)
  const dayMap: Record<string, number> = {};
  for (const row of dailyRows || []) {
    if (row?.view_date) {
      dayMap[String(row.view_date).slice(0, 10)] = Number(row.views || 0);
    }
  }

  const dailyViews: Array<{ date: string; label: string; views: number }> = [];
  let views7d = 0;
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const v = dayMap[iso] || 0;
    views7d += v;
    dailyViews.push({
      date: iso,
      label: `${dd}/${mm}`,
      views: v,
    });
  }

  const reviewList = reviews || [];
  const ratingCount = reviewList.length;
  const ratingAvg =
    ratingCount > 0
      ? Number((reviewList.reduce((acc: number, r: any) => acc + Number(r.rating || 0), 0) / ratingCount).toFixed(1))
      : null;

  return {
    businesses: myBusinesses,
    activeBusiness: active,
    offerings: offerings || [],
    posts: enrichedPosts,
    reviews: reviewList,
    stats: {
      totalViews: Number(active.view_count || 0),
      views7d,
      contactClicks: Number(active.contact_clicks || 0),
      totalPosts: enrichedPosts.length,
      publishedPosts: enrichedPosts.filter((p: any) => p.is_published !== false).length,
      totalSaves,
      ratingAvg,
      ratingCount,
      dailyViews,
    },
  };
});
