import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server';

export default defineEventHandler(async (event) => {
  const query = getQuery(event) as { province?: string; sector?: string; mine?: string };

  try {
    const client = await serverSupabaseClient<any>(event);
    let userId: string | null = null;

    if (query.mine === '1') {
      try {
        const u = await serverSupabaseUser(event);
        userId = (u as any)?.id || (u as any)?.sub || null;
      } catch {
        const { data } = await client.auth.getUser();
        userId = data?.user?.id || null;
      }
      if (!userId) {
        return { businesses: [] };
      }
    }

    let req = client
      .from('businesses')
      .select('id, owner_id, name, slug, sector, logo_url, cover_url, description, province, region, address, geo_lat, geo_lng, status, created_at')
      .order('created_at', { ascending: false });

    if (query.mine === '1' && userId) {
      req = req.eq('owner_id', userId);
    } else {
      req = req.eq('status', 'approved');
    }

    if (query.province) {
      req = req.ilike('province', `%${query.province}%`);
    }
    if (query.sector && query.sector !== 'Tất cả') {
      req = req.eq('sector', query.sector);
    }

    const { data, error } = await req;
    if (error || !Array.isArray(data)) {
      return { businesses: [] };
    }

    // Đếm rating trung bình nếu có review
    const ids = data.map((b: any) => b.id);
    const ratingMap: Record<number, { sum: number; count: number }> = {};
    if (ids.length) {
      const { data: revs } = await client
        .from('business_reviews')
        .select('business_id, rating')
        .in('business_id', ids);

      for (const r of revs || []) {
        const bid = Number(r.business_id);
        if (!ratingMap[bid]) ratingMap[bid] = { sum: 0, count: 0 };
        ratingMap[bid]!.sum += Number(r.rating || 0);
        ratingMap[bid]!.count += 1;
      }
    }

    const businesses = data.map((b: any) => {
      const stat = ratingMap[b.id];
      return {
        ...b,
        reviewCount: stat?.count || 0,
        ratingAvg: stat && stat.count > 0 ? Number((stat.sum / stat.count).toFixed(1)) : null,
      };
    });

    return { businesses };
  } catch {
    return { businesses: [] };
  }
});
