import { push } from 'notivue';
import type { Database } from '~/types/database.types';

export interface VinaPinItem {
  databaseId: number;
  id: number;
  slug: string;
  sku: string;
  name: string;
  title: string;
  location: string;
  region: string;
  category: string;
  categoryLabel: string;
  image: { sourceUrl: string };
  author: string;
  desc: string;
  allPaStyle: { nodes: Array<{ name: string }> };
}

export const useWishlist = () => {
  const supabase = useSupabaseClient<Database>();
  const user = useSupabaseUser();
  const session = useSupabaseSession();
  const localePath = useLocalePath();

  const wishlist = useState<VinaPinItem[]>('wishlist', () => []);
  const isLoaded = useState<boolean>('wishlist_loaded', () => false);
  const loadedForUser = useState<string | null>('wishlist_user', () => null);

  const userId = computed(() => user.value?.sub || session.value?.user?.id || null);

  const loadWishlist = async (force = false) => {
    if (!userId.value) {
      wishlist.value = [];
      loadedForUser.value = null;
      isLoaded.value = true;
      return;
    }

    if (!force && isLoaded.value && loadedForUser.value === userId.value) {
      return;
    }

    const { data, error } = await supabase
      .from('saved_pins')
      .select('post_id, posts(*)')
      .eq('user_id', userId.value)
      .order('created_at', { ascending: false });

    if (error) {
      return;
    }

    const categoryLabels: Record<string, string> = {
      'for-you': 'Khám phá',
      'van-hoa': 'Văn hóa',
      'su-kien': 'Sự kiện nổi bật',
      'lang-nghe': 'Làng nghề',
      'di-san': 'Di sản',
      'con-nguoi': 'Con người',
      'trai-nghiem': 'Trải nghiệm',
      'le-hoi': 'Lễ hội',
    };

    wishlist.value = (data || [])
      .map((row: any) => row.posts)
      .filter(Boolean)
      .map((p: any) => ({
        databaseId: p.id,
        id: p.id,
        slug: p.slug,
        sku: `VL${p.id}`,
        name: p.title,
        title: p.title,
        location: p.location,
        region: p.region,
        category: p.category,
        categoryLabel: categoryLabels[p.category] || 'Khám phá',
        image: { sourceUrl: p.image_url },
        author: p.author_name,
        desc: p.description,
        allPaStyle: { nodes: [{ name: `${p.location} · ${p.region}` }] },
      }));

    loadedForUser.value = userId.value;
    isLoaded.value = true;
  };

  const toggleWishlist = async (item: VinaPinItem) => {
    if (!userId.value) {
      push.info('Vui lòng đăng nhập tài khoản Khách du lịch hoặc Doanh nghiệp để lưu địa điểm.');
      await navigateTo(localePath('/login'));
      return false;
    }

    const exists = wishlist.value.some((existing) => existing.databaseId === item.databaseId);
    const previous = [...wishlist.value];

    if (exists) {
      wishlist.value = wishlist.value.filter((existing) => existing.databaseId !== item.databaseId);
      const { error } = await supabase
        .from('saved_pins')
        .delete()
        .eq('user_id', userId.value)
        .eq('post_id', item.databaseId);

      if (error) {
        wishlist.value = previous;
        push.error('Không thể bỏ lưu địa điểm lúc này.');
        return false;
      }
      push.success(`Đã bỏ lưu "${item.location}"`);
    } else {
      wishlist.value = [item, ...wishlist.value];
      const { error } = await supabase.from('saved_pins').insert({
        user_id: userId.value,
        post_id: item.databaseId,
      });

      if (error) {
        wishlist.value = previous;
        push.error('Không thể lưu địa điểm lúc này.');
        return false;
      }
      push.success(`Đã lưu "${item.location}" vào tài khoản`);
    }

    return true;
  };

  const removeFromList = async (databaseId: number) => {
    const existing = wishlist.value.find((item) => item.databaseId === databaseId);
    if (existing) {
      await toggleWishlist(existing);
    }
  };

  if (import.meta.client) {
    watch(
      userId,
      (val) => {
        if (val) {
          loadWishlist();
        } else {
          wishlist.value = [];
          loadedForUser.value = null;
        }
      },
      { immediate: true }
    );
  }

  return {
    wishlist,
    isLoaded,
    loadWishlist,
    toggleWishlist,
    removeFromList,
  };
};
