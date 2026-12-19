export type VinaAccountRole = 'traveler' | 'business';

export const useAccountRole = () => {
  const supabase = useSupabaseClient<any>();
  const user = useSupabaseUser();
  const session = useSupabaseSession();
  const { t } = useI18n();

  const currentUser = computed(() => user.value || session.value?.user || null);
  const userId = computed(() => (currentUser.value as any)?.id || (currentUser.value as any)?.sub || null);

  const isAdmin = useState<boolean>('vinalens_is_admin', () => false);
  const dbRole = useState<VinaAccountRole | null>('vinalens_db_role', () => null);
  const checkedForUser = useState<string | null>('vinalens_role_checked_for', () => null);
  const roleLoading = useState<boolean>('vinalens_role_loading', () => false);
  const watcherAttached = useState<boolean>('vinalens_role_watcher_attached', () => false);

  const accountRole = computed<VinaAccountRole>(() => {
    if (dbRole.value === 'business' || dbRole.value === 'traveler') return dbRole.value;
    // Chỉ dùng metadata làm dự phòng khi DB chưa chạy migration cột role
    const metaRole =
      (currentUser.value as any)?.user_metadata?.account_type ||
      (session.value?.user as any)?.user_metadata?.account_type;
    if (metaRole === 'business') return 'business';
    return 'traveler';
  });

  const isBusiness = computed(() => Boolean(currentUser.value) && (accountRole.value === 'business' || isAdmin.value));
  const isTraveler = computed(() => Boolean(currentUser.value) && !isBusiness.value);
  const canPublish = computed(() => isBusiness.value);

  const roleLabel = computed(() => {
    if (isAdmin.value) return t('roles.admin');
    if (accountRole.value === 'business') return t('roles.business');
    return t('roles.traveler');
  });

  const refreshRoleAndAdmin = async (force = false) => {
    if (!userId.value) {
      isAdmin.value = false;
      dbRole.value = null;
      checkedForUser.value = null;
      return;
    }
    if (!force && (checkedForUser.value === userId.value || roleLoading.value)) return;
    roleLoading.value = true;

    try {
      const [{ data: adminFlag }, { data: profile, error: profErr }] = await Promise.all([
        supabase.rpc('is_admin'),
        supabase.from('profiles').select('role').eq('id', userId.value).maybeSingle(),
      ]);
      isAdmin.value = Boolean(adminFlag);
      if (!profErr && profile?.role) {
        dbRole.value = profile.role === 'business' ? 'business' : 'traveler';
      } else if (!profErr && !profile) {
        // Tài khoản cũ chưa có bản ghi profiles -> mặc định traveler
        dbRole.value = 'traveler';
      } else {
        dbRole.value = null;
      }
    } catch {
      isAdmin.value = false;
      dbRole.value = null;
    } finally {
      checkedForUser.value = userId.value;
      roleLoading.value = false;
    }
  };

  if (import.meta.client && !watcherAttached.value) {
    watcherAttached.value = true;
    watch(
      userId,
      (val) => {
        if (val) refreshRoleAndAdmin();
        else {
          isAdmin.value = false;
          dbRole.value = null;
          checkedForUser.value = null;
          roleLoading.value = false;
        }
      },
      { immediate: true }
    );
  }

  return {
    currentUser,
    userId,
    accountRole,
    isBusiness,
    isTraveler,
    isTourist: isTraveler,
    isAdmin,
    canPublish,
    roleLabel,
    refreshRoleAndAdmin,
    refreshAdminFlag: refreshRoleAndAdmin,
  };
};
