import { fetchVinaPostsFromDb } from '~~/server/utils/supabasePosts';

export default defineEventHandler(async (event) => {
  const { search, category, province, order = 'DESC', field = 'DATE' } = getQuery(event) as Record<
    string,
    string | undefined
  >;
  const nodes = await fetchVinaPostsFromDb(event, { search, category, province, order, field });

  return {
    products: {
      nodes,
      pageInfo: {
        hasNextPage: false,
        endCursor: null,
      },
    },
  };
});
