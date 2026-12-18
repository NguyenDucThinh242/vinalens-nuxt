export const DEFAULT_B2B_DEMO_BANNER = '/images/vinalens-ninh-binh-banner.jpg';

export const useB2BShowcaseConfig = () => {
  const supabase = useSupabaseClient<any>();
  const { userId, isAdmin } = useAccountRole();

  const packageImages = useState<Record<string, string>>('vl_b2b_pkg_images', () => ({}));
  const demoBannerImage = useState<string>('vl_b2b_demo_banner', () => DEFAULT_B2B_DEMO_BANNER);
  const showcasePostIds = useState<number[] | null>('vl_b2b_showcase_ids', () => null);
  const loaded = useState<boolean>('vl_b2b_cfg_loaded', () => false);

  const loadB2BConfig = async (force = false) => {
    if (loaded.value && !force) return;
    try {
      const { data, error } = await supabase
        .from('b2b_site_config')
        .select('key, value')
        .in('key', ['package_images', 'demo_banner_image', 'showcase_post_ids']);
      if (error || !Array.isArray(data)) return;

      for (const row of data) {
        if (row.key === 'package_images' && row.value && typeof row.value === 'object') {
          packageImages.value = row.value as Record<string, string>;
        } else if (row.key === 'demo_banner_image') {
          const url = typeof row.value === 'string' ? row.value : row.value?.url;
          demoBannerImage.value = url || DEFAULT_B2B_DEMO_BANNER;
        } else if (row.key === 'showcase_post_ids' && Array.isArray(row.value)) {
          showcasePostIds.value = row.value.map((n: any) => Number(n)).filter((n: number) => Number.isFinite(n));
        }
      }
      loaded.value = true;
    } catch {}
  };

  const getPackageImage = (slug: string, fallback: string): string => {
    return packageImages.value?.[slug] || fallback;
  };

  const uploadAdminB2BImage = async (file: File): Promise<string> => {
    if (!isAdmin.value || !userId.value) {
      throw new Error('Chỉ tài khoản Admin mới có quyền đổi ảnh.');
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId.value}/b2b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    const { error } = await supabase.storage.from('post-images').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
    const { data } = supabase.storage.from('post-images').getPublicUrl(path);
    if (!data?.publicUrl) throw new Error('Không lấy được đường dẫn ảnh.');
    return data.publicUrl;
  };

  const setPackageImage = async (slug: string, url: string | null) => {
    const next = { ...packageImages.value };
    if (url) next[slug] = url;
    else delete next[slug];
    const { error } = await supabase.from('b2b_site_config').upsert({
      key: 'package_images',
      value: next,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    packageImages.value = next;
  };

  const setDemoBannerImage = async (url: string | null) => {
    const finalUrl = url || DEFAULT_B2B_DEMO_BANNER;
    const { error } = await supabase.from('b2b_site_config').upsert({
      key: 'demo_banner_image',
      value: { url: finalUrl },
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    demoBannerImage.value = finalUrl;
  };

  const saveShowcasePostIds = async (ids: number[]) => {
    const clean = Array.from(new Set(ids.map((n) => Number(n)).filter((n) => Number.isFinite(n))));
    const { error } = await supabase.from('b2b_site_config').upsert({
      key: 'showcase_post_ids',
      value: clean,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    showcasePostIds.value = clean;
  };

  return {
    packageImages,
    demoBannerImage,
    showcasePostIds,
    loadB2BConfig,
    getPackageImage,
    uploadAdminB2BImage,
    setPackageImage,
    setDemoBannerImage,
    saveShowcasePostIds,
  };
};
