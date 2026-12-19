export interface SiteTranslationEntry {
  source_key: string;
  vi_text: string;
  en_text: string;
  updated_at?: string;
}

export function normalizeTranslationKey(raw: string): string {
  return (raw || '').replace(/\s+/g, ' ').trim();
}

export const useSiteTranslations = () => {
  const supabase = useSupabaseClient<any>();
  const { userId, isAdmin } = useAccountRole();

  const dict = useState<Record<string, SiteTranslationEntry>>('vinalens_site_translations', () => ({}));
  const loaded = useState<boolean>('vinalens_site_translations_loaded', () => false);
  const editMode = useState<boolean>('vinalens_admin_edit_mode', () => false);
  const version = useState<number>('vinalens_site_translations_ver', () => 0);

  // Reverse index so if DOM already holds vi_text or en_text, we still find its source_key
  const reverseIndex = computed(() => {
    const rev: Record<string, string> = {};
    for (const [key, entry] of Object.entries(dict.value)) {
      rev[key] = key;
      if (entry.vi_text) rev[normalizeTranslationKey(entry.vi_text)] = key;
      if (entry.en_text) rev[normalizeTranslationKey(entry.en_text)] = key;
    }
    return rev;
  });

  const loadTranslations = async (force = false) => {
    if (loaded.value && !force) return;
    try {
      const { data, error } = await supabase
        .from('site_translations')
        .select('source_key, vi_text, en_text, updated_at');
      if (!error && Array.isArray(data)) {
        const next: Record<string, SiteTranslationEntry> = {};
        for (const row of data) {
          if (!row?.source_key) continue;
          next[normalizeTranslationKey(row.source_key)] = {
            source_key: normalizeTranslationKey(row.source_key),
            vi_text: row.vi_text ?? row.source_key,
            en_text: row.en_text ?? row.source_key,
            updated_at: row.updated_at,
          };
        }
        dict.value = next;
        loaded.value = true;
        version.value++;
      }
    } catch {
      // Bỏ qua nếu offline hoặc bảng chưa sẵn sàng
    }
  };

  const resolveKey = (rawText: string): string => {
    const norm = normalizeTranslationKey(rawText);
    if (!norm) return '';
    return reverseIndex.value[norm] || norm;
  };

  const getEntryForText = (rawText: string): SiteTranslationEntry => {
    const key = resolveKey(rawText);
    const existing = dict.value[key];
    if (existing) return existing;
    return {
      source_key: key,
      vi_text: rawText.trim(),
      en_text: rawText.trim(),
    };
  };

  const saveTranslation = async (sourceKey: string, viText: string, enText: string) => {
    if (!isAdmin.value) {
      throw new Error('Chỉ tài khoản Admin mới có quyền lưu nội dung.');
    }
    const key = normalizeTranslationKey(sourceKey);
    if (!key) throw new Error('Không xác định được chuỗi gốc cần sửa.');

    const cleanVi = viText.trim();
    const cleanEn = enText.trim();

    const payload = {
      source_key: key,
      vi_text: cleanVi || key,
      en_text: cleanEn || cleanVi || key,
      updated_by: userId.value || null,
      updated_at: new Date().toISOString(),
    };

    const prevEntry = dict.value[key];
    const nextEntry: SiteTranslationEntry = {
      source_key: key,
      vi_text: payload.vi_text,
      en_text: payload.en_text,
      updated_at: payload.updated_at,
    };

    // Cập nhật ngay trên giao diện (optimistic) để Admin không phải chờ mạng
    dict.value = {
      ...dict.value,
      [key]: nextEntry,
    };
    version.value++;

    try {
      const result: any = await Promise.race([
        supabase.from('site_translations').upsert(payload, { onConflict: 'source_key' }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Lưu quá lâu (quá 10 giây). Vui lòng thử lại.')), 10000)
        ),
      ]);
      if (result?.error) throw result.error;
    } catch (err) {
      // Hoàn tác nếu Supabase báo lỗi
      const copy = { ...dict.value };
      if (prevEntry) copy[key] = prevEntry;
      else delete copy[key];
      dict.value = copy;
      version.value++;
      throw err;
    }
  };

  const resetTranslation = async (sourceKey: string) => {
    if (!isAdmin.value) {
      throw new Error('Chỉ tài khoản Admin mới có quyền xoá bản ghi chỉnh sửa.');
    }
    const key = normalizeTranslationKey(sourceKey);
    if (!key) return;

    const { error } = await supabase.from('site_translations').delete().eq('source_key', key);
    if (error) throw error;

    const copy = { ...dict.value };
    delete copy[key];
    dict.value = copy;
    version.value++;
  };

  return {
    dict,
    loaded,
    editMode,
    version,
    reverseIndex,
    loadTranslations,
    resolveKey,
    getEntryForText,
    saveTranslation,
    resetTranslation,
  };
};
