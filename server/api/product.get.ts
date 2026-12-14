import { fetchVinaPostDetailFromDb } from '~~/server/utils/supabasePosts';

export default defineEventHandler(async (event) => {
  const { slug, sku } = getQuery(event) as { slug?: string; sku?: string };
  const product = await fetchVinaPostDetailFromDb(event, slug, sku);

  if (!product) {
    throw createError({ statusCode: 404, statusMessage: 'Destination not found' });
  }

  return { product };
});
