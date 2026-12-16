export type VinaAccountRole = 'tourist' | 'business';

export const useAccountRole = () => {
  const supabase = useSupabaseClient<any>();
  const user = useSupabaseUser();
  const session = useSupabaseSession();

  const currentUser = computed(() => user.value || session.value?.user || null);
  const userId = computed(() => (currentUser.value as any)?.id || (currentUser.value as any)?.sub || null);

  const isAdmin = useState<boolean>('vinalens_is_admin', () => false);
  const checkedAdminFor = useState<string | null>('vinalens_admin_checked_for', () => null);

  const accountRole = computed<VinaAccountRole>(() => {
    const metaRole =
      (currentUser.value as any)?.user_metadata?.account_type ||
      (session.value?.user as any)?.user_metadata?.account_type;
    if (metaRole === 'business') return 'business';
    if (metaRole === 'tourist') return 'tourist';
    return 'tourist';
  });

  const isBusiness = computed(() => accountRole.value === 'business' || isAdmin.value);
  const isTourist = computed(() => Boolean(currentUser.value) && !isBusiness.value);
  const canPublish = computed(() => isBusiness.value);

  const roleLabel = computed(() => {
    if (isAdmin.value) return 'Quản trị / SME';
    if (accountRole.value === 'business') return 'Doanh nghiệp';
    return 'Khách du lịch';
  });

  const refreshAdminFlag = async () => {
    if (!userId.value) {
      isAdmin.value = false;
      checkedAdminFor.value = null;
      return;
    }
    if (checkedAdminFor.value === userId.value) return;
    try {
      const { data } = await supabase.rpc('is_admin');
      isAdmin.value = Boolean(data);
    } catch {
      isAdmin.value = false;
    } finally {
      checkedAdminFor.value = userId.value;
    }
  };

  if (import.meta.client) {
    watch(
      userId,
      (val) => {
        if (val) refreshAdminFlag();
        else {
          isAdmin.value = false;
          checkedAdminFor.value = null;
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
    isTourist,
    isAdmin,
    canPublish,
    roleLabel,
    refreshAdminFlag,
  };
};
