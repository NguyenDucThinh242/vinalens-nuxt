import { push } from 'notivue';
import type { Database } from '~/types/database.types';
import { useVisitorIp } from '~/composables/useVisitorIp';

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
  const { visitorId, ensureVisitor } = useVisitorIp();

  const wishlist = useState<VinaPinItem[]>('wishlist', () => []);
  const isLoaded = useState<boolean>('wishlist_loaded', () => false);
  const loadedForKey = useState<string | null>('wishlist_user', () => null);

  const userId = computed(() => user.value?.sub || session.value?.user?.id || null);
  const storageKey = computed(() => `vinalens-saved-${visitorId.value || 'ip-guest'}`);

  const readIpSaved = (): VinaPinItem[] => {
    if (!import.meta.client) return [];
    try {
      const raw = localStorage.getItem(storageKey.value);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const writeIpSaved = (items: VinaPinItem[]) => {
    if (!import.meta.client) return;
    try {
      localStorage.setItem(storageKey.value, JSON.stringify(items));
    } catch {}
  };

  const loadWishlist = async (force = false) => {
    if (!userId.value) {
      await ensureVisitor();
      const key = storageKey.value;
      if (!force && isLoaded.value && loadedForKey.value === key) return;
      wishlist.value = readIpSaved();
      loadedForKey.value = key;
      isLoaded.value = true;
      return;
    }

    if (!force && isLoaded.value && loadedForKey.value === userId.value) {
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

    loadedForKey.value = userId.value;
    isLoaded.value = true;
  };

  const toggleWishlist = async (item: VinaPinItem) => {
    const exists = wishlist.value.some((existing) => existing.databaseId === item.databaseId);

    // Chế độ mặc định cho khách xem: dùng phiên theo IP riêng, không bắt tạo tài khoản
    if (!userId.value) {
      await ensureVisitor();
      if (exists) {
        wishlist.value = wishlist.value.filter((existing) => existing.databaseId !== item.databaseId);
        writeIpSaved(wishlist.value);
        push.success(`Đã bỏ lưu "${item.location}"`);
      } else {
        wishlist.value = [item, ...wishlist.value];
        writeIpSaved(wishlist.value);
        push.success(`Đã lưu "${item.location}" theo phiên IP của bạn`);
      }
      return true;
    }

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
      push.success(`Đã lưu "${item.location}"`);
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
      [userId, visitorId],
      () => {
        loadWishlist();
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
