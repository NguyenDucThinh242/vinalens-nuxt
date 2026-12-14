import { fetchVinaPostsFromDb } from '~~/server/utils/supabasePosts';

export default defineEventHandler(async (event) => {
  const posts = await fetchVinaPostsFromDb(event);

  const items = [
    { id: 'cat-van-hoa', name: 'Bản tin văn hoá', slug: 'van-hoa', image: { sourceUrl: '/images/hoi-an.svg' } },
    { id: 'cat-su-kien', name: 'Sự kiện nổi bật', slug: 'su-kien', image: { sourceUrl: '/images/da-nang.svg' } },
    { id: 'cat-for-you', name: 'Khám phá', slug: 'for-you', image: { sourceUrl: '/images/ha-giang.svg' } },
    { id: 'reg-1', name: 'Trung du & Miền núi Bắc Bộ', slug: 'trung-du-mien-nui-bac-bo', image: { sourceUrl: '/images/mu-cang-chai.svg' } },
    { id: 'reg-2', name: 'Đồng bằng sông Hồng', slug: 'dong-bang-song-hong', image: { sourceUrl: '/images/ha-long.svg' } },
    { id: 'reg-3', name: 'Bắc Trung Bộ', slug: 'bac-trung-bo', image: { sourceUrl: '/images/hue.svg' } },
    { id: 'reg-4', name: 'Nam Trung Bộ', slug: 'nam-trung-bo', image: { sourceUrl: '/images/hoi-an.svg' } },
    { id: 'reg-5', name: 'Tây Nguyên', slug: 'tay-nguyen', image: { sourceUrl: '/images/tay-nguyen.svg' } },
    { id: 'reg-6', name: 'Đồng bằng sông Cửu Long', slug: 'dong-bang-song-cuu-long', image: { sourceUrl: '/images/cho-noi.svg' } },
  ];

  const nodes = items.map((item) => {
    const matching = posts.filter(
      (p) => p.categoryLabel === item.name || p.region === item.name || p.category === item.slug
    );
    return {
      ...item,
      products: { nodes: matching },
      children: { nodes: [item] },
    };
  });

  return {
    productCategories: {
      nodes,
    },
  };
});
