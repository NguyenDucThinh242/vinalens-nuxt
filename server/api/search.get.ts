import { fetchVinaPostsFromDb } from '~~/server/utils/supabasePosts';

export default defineEventHandler(async (event) => {
  const { search = '' } = getQuery(event) as { search?: string };
  const all = await fetchVinaPostsFromDb(event, { search });
  const nodes = all.slice(0, 6);

  return {
    products: {
      nodes,
    },
  };
});
