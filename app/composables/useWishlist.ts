import { push } from 'notivue';
import type { Database } from '~/types/database.types';
import { computeJourneyStats, resolvePinProvince } from '~/utils/travelMap';

export interface SaveToastState {
  visible: boolean;
  provinceName: string;
  provinceSlug: string;
  provinceCount: number;
  totalProvinces: number;
  totalSaved: number;
  timestamp: number;
}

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
  videoUrl?: string | null;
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
  const saveToast = useState<SaveToastState>('save_journey_toast', () => ({
    visible: false,
    provinceName: '',
    provinceSlug: '',
    provinceCount: 0,
    totalProvinces: 0,
    totalSaved: 0,
    timestamp: 0,
  }));

  const dismissSaveToast = () => {
    saveToast.value = { ...saveToast.value, visible: false };
  };

  const userId = computed(() => (user.value as any)?.id || (user.value as any)?.sub || session.value?.user?.id || null);

  const categoryLabels: Record<string, string> = {
    'for-you': 'Khám phá',
    'am-thuc': 'Ẩm thực',
    'su-kien': 'Sự kiện nổi bật',
    'lang-nghe': 'Làng nghề',
    'di-san': 'Di sản',
    'con-nguoi': 'Con người',
    'trai-nghiem': 'Trải nghiệm',
    'le-hoi': 'Lễ hội',
  };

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
      isLoaded.value = true;
      return;
    }

    wishlist.value = (data || [])
      .map((row: any) => row.posts)
      .filter(Boolean)
      .map((p: any) => {
        const imgs = Array.isArray(p.images) && p.images.length > 0 ? p.images : [p.image_url];
        return {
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
          image: { sourceUrl: imgs[0] || p.image_url },
          videoUrl: p.video_url || null,
          author: p.author_name,
          desc: p.description,
          allPaStyle: { nodes: [{ name: `${p.location} · ${p.region}` }] },
        };
      });

    loadedForUser.value = userId.value;
    isLoaded.value = true;
  };

  const toggleWishlist = async (item: VinaPinItem) => {
    if (!userId.value) {
      push.info('Vui lòng đăng nhập tài khoản Khách du lịch hoặc Doanh nghiệp để lưu địa điểm.');
      await navigateTo(localePath('/login'));
      return false;
    }

    const exists = wishlist.value.some(
      (existing) => existing.databaseId === item.databaseId || (existing.slug && existing.slug === item.slug)
    );
    const previous = [...wishlist.value];

    if (exists) {
      wishlist.value = wishlist.value.filter(
        (existing) => existing.databaseId !== item.databaseId && existing.slug !== item.slug
      );
    } else {
      wishlist.value = [item, ...wishlist.value];
    }

    try {
      const res: any = await $fetch('/api/saved-posts/toggle', {
        method: 'POST',
        body: {
          postId: item.databaseId,
          slug: item.slug,
          imageUrl: item.image?.sourceUrl,
          title: item.title || item.name,
          action: exists ? 'unsave' : 'save',
        },
      });

      if (res?.saved && res?.postId && res.postId !== item.databaseId) {
        // Đồng bộ lại từ DB nếu postId thật trên Postgres khác với ID tạm
        await loadWishlist(true);
      }

      if (exists) {
        push.success(`Đã bỏ lưu "${item.location || item.name}"`);
      } else {
        const stats = computeJourneyStats(wishlist.value);
        const match = resolvePinProvince(item);
        const provName = match?.province.name || item.location || 'Việt Nam';
        const provSlug = match?.province.slug || '';
        const provCount = provSlug ? stats.countsBySlug[provSlug] || 1 : wishlist.value.length;

        const now = Date.now();
        saveToast.value = {
          visible: true,
          provinceName: provName,
          provinceSlug: provSlug,
          provinceCount: provCount,
          totalProvinces: stats.litProvinceCount,
          totalSaved: wishlist.value.length,
          timestamp: now,
        };
        if (import.meta.client) {
          setTimeout(() => {
            if (saveToast.value.timestamp === now) {
              saveToast.value = { ...saveToast.value, visible: false };
            }
          }, 4200);
        }
      }
      return true;
    } catch (err: any) {
      wishlist.value = previous;
      const msg = err?.data?.statusMessage || err?.statusMessage || err?.message || 'Không thể lưu địa điểm lúc này.';
      push.error(msg);
      return false;
    }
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
    saveToast,
    dismissSaveToast,
    loadWishlist,
    toggleWishlist,
    removeFromList,
  };
};
