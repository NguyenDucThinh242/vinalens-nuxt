import { fetchVinaPostsFromDb } from '~~/server/utils/supabasePosts';

export default defineEventHandler(async (event) => {
  const { search = '' } = getQuery(event) as { search?: string };
  const trimmed = search.trim();
  const all = await fetchVinaPostsFromDb(event, {
    search: trimmed,
    field: trimmed ? 'DATE' : 'RANDOM',
  });

  // Khi chưa nhập từ khoá: ưu tiên lấy đa dạng danh mục & vùng miền (không để toàn đồ ăn)
  if (!trimmed) {
    const picked: any[] = [];
    const usedCats = new Set<string>();
    const usedRegions = new Set<string>();
    for (const item of all) {
      if (picked.length >= 6) break;
      const cat = item.category || '';
      const reg = item.region || '';
      if (!usedCats.has(cat) && !usedRegions.has(reg)) {
        picked.push(item);
        usedCats.add(cat);
        usedRegions.add(reg);
      }
    }
    for (const item of all) {
      if (picked.length >= 6) break;
      if (!picked.some((p) => p.databaseId === item.databaseId)) {
        picked.push(item);
      }
    }
    return {
      products: {
        nodes: picked,
      },
    };
  }

  return {
    products: {
      nodes: all.slice(0, 6),
    },
  };
});
