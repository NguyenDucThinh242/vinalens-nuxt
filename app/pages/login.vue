<!--app/pages/login.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import type { VinaAccountRole } from '~/composables/useAccountRole';

const { t } = useI18n();
useHead(() => ({ title: t('auth.page_title') }));

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const session = useSupabaseSession();
const redirectInfo = useSupabaseCookieRedirect();
const localePath = useLocalePath();

const { refreshRoleAndAdmin } = useAccountRole();
const mode = ref<'login' | 'register' | 'magic'>('login');
const accountRole = ref<VinaAccountRole>('traveler');
const email = ref('');
const password = ref('');
const displayName = ref('');
const loading = ref(false);
const redirecting = ref(false);
const errorMsg = ref('');
const infoMsg = ref('');

const selectRole = (role: VinaAccountRole) => {
  accountRole.value = role;
};

const withTimeout = <T,>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });

const friendlyAuthError = (err: any): string => {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Tài khoản chưa được xác nhận email. Vui lòng kiểm tra hộp thư đến.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Bạn thử đăng nhập quá nhiều lần. Vui lòng chờ 1 phút rồi thử lại.';
  }
  return err?.message || t('auth.auth_error');
};

const finishRedirect = async () => {
  if (redirecting.value) return;
  redirecting.value = true;
  const rawPath = redirectInfo.pluck();
  const safePath =
    rawPath && !rawPath.includes('/login') && !rawPath.includes('/confirm')
      ? rawPath
      : localePath('/');
  try {
    await navigateTo(safePath, { replace: true });
  } catch {
    if (import.meta.client) {
      window.location.href = safePath;
    }
  }
};

watch(
  () => user.value || session.value?.user,
  (u) => {
    if (u && !loading.value) {
      finishRedirect();
    }
  },
  { immediate: true }
);

const handleSubmit = async () => {
  if (loading.value) return;
  errorMsg.value = '';
  infoMsg.value = '';
  loading.value = true;

  try {
    if (mode.value === 'login') {
      const { error } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: email.value.trim(),
          password: password.value,
        }),
        12000,
        'Kết nối đăng nhập quá lâu. Vui lòng kiểm tra mạng và thử lại.'
      );
      if (error) throw error;

      // Không để việc tải quyền bị treo làm kẹt nút đăng nhập
      await Promise.race([
        refreshRoleAndAdmin(true).catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 3500)),
      ]);
      push.success(t('auth.login_success'));
      await finishRedirect();
    } else if (mode.value === 'register') {
      const { data, error } = await withTimeout(
        supabase.auth.signUp({
          email: email.value.trim(),
          password: password.value,
          options: {
            emailRedirectTo: `${window.location.origin}/confirm`,
            data: {
              display_name: displayName.value.trim() || email.value.split('@')[0],
              account_type: accountRole.value,
            },
          },
        }),
        12000,
        'Kết nối đăng ký quá lâu. Vui lòng thử lại.'
      );
      if (error) throw error;

      if (data.session) {
        if (data.user?.id) {
          await supabase.from('profiles').upsert(
            {
              id: data.user.id,
              display_name: displayName.value.trim() || email.value.split('@')[0],
              role: accountRole.value,
            },
            { onConflict: 'id', ignoreDuplicates: true }
          );
        }
        await Promise.race([
          refreshRoleAndAdmin(true).catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 3500)),
        ]);
        push.success(
          t('auth.register_success', {
            role: accountRole.value === 'business' ? t('roles.business') : t('roles.traveler'),
          })
        );
        await finishRedirect();
      } else {
        infoMsg.value = t('auth.verify_email_sent');
      }
    } else {
      const { error } = await withTimeout(
        supabase.auth.signInWithOtp({
          email: email.value.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/confirm`,
          },
        }),
        12000,
        'Kết nối gửi liên kết quá lâu. Vui lòng thử lại.'
      );
      if (error) throw error;
      infoMsg.value = t('auth.magic_link_sent');
    }
  } catch (err: any) {
    errorMsg.value = friendlyAuthError(err);
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="min-h-[calc(100vh-140px)] flex items-center justify-center p-4">
    <div class="w-full max-w-md rounded-[32px] bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.08)] p-6 lg:p-8">
      <div class="flex flex-col items-center text-center mb-5">
        <img src="/logo-icon.png" alt="VINALENS" class="w-16 h-16 object-contain mb-3" />
        <h1 class="text-2xl font-black tracking-tight">
          {{ $t('auth.welcome') }} <span class="text-[#54713d] dark:text-[#8fb573]">VINALENS</span>
        </h1>
        <p class="text-sm text-[#5f5f5f] dark:text-[#a3a3a3] mt-1">
          {{ $t('auth.subtitle') }}
        </p>
      </div>

      <div v-if="mode === 'register'" class="mb-5 space-y-2">
        <div class="text-xs font-bold text-neutral-700 dark:text-neutral-300">
          {{ $t('auth.choose_role') }}
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            @click="selectRole('traveler')"
            :class="[
              'text-left p-3 rounded-2xl border transition active:scale-[0.99]',
              accountRole === 'traveler'
                ? 'border-[#54713d] bg-[#54713d]/10 dark:bg-[#54713d]/25 ring-2 ring-[#54713d]/25'
                : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600',
            ]">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-extrabold text-neutral-900 dark:text-white">{{ $t('roles.traveler') }}</span>
              <span v-if="accountRole === 'traveler'" class="w-2 h-2 rounded-full bg-[#54713d] dark:bg-[#fbe454]"></span>
            </div>
            <p class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 leading-snug">
              {{ $t('auth.traveler_desc') }}
            </p>
          </button>

          <button
            type="button"
            @click="selectRole('business')"
            :class="[
              'text-left p-3 rounded-2xl border transition active:scale-[0.99]',
              accountRole === 'business'
                ? 'border-[#54713d] bg-[#54713d]/10 dark:bg-[#54713d]/25 ring-2 ring-[#54713d]/25'
                : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600',
            ]">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-extrabold text-neutral-900 dark:text-white">{{ $t('roles.business') }}</span>
              <span v-if="accountRole === 'business'" class="w-2 h-2 rounded-full bg-[#54713d] dark:bg-[#fbe454]"></span>
            </div>
            <p class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 leading-snug">
              {{ $t('auth.business_desc') }}
            </p>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-neutral-100 dark:bg-neutral-800 mb-5 text-xs font-semibold">
        <button
          type="button"
          @click="mode = 'login'; errorMsg = ''; infoMsg = ''"
          :class="['py-2 rounded-full transition', mode === 'login' ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'text-neutral-600 dark:text-neutral-300']">
          {{ $t('auth.tab_login') }}
        </button>
        <button
          type="button"
          @click="mode = 'register'; errorMsg = ''; infoMsg = ''"
          :class="['py-2 rounded-full transition', mode === 'register' ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'text-neutral-600 dark:text-neutral-300']">
          {{ $t('auth.tab_register') }}
        </button>
        <button
          type="button"
          @click="mode = 'magic'; errorMsg = ''; infoMsg = ''"
          :class="['py-2 rounded-full transition', mode === 'magic' ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'text-neutral-600 dark:text-neutral-300']">
          {{ $t('auth.tab_magic') }}
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div v-if="mode === 'register'">
          <label class="block text-xs font-semibold mb-1.5 text-neutral-600 dark:text-neutral-300">
            {{ $t('auth.display_name_label') }}
          </label>
          <input
            v-model="displayName"
            type="text"
            :placeholder="accountRole === 'business' ? $t('auth.display_name_business_ph') : $t('auth.display_name_traveler_ph')"
            class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none focus:ring-2 focus:ring-[#54713d] text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('auth.email_label') }}</label>
          <input
            v-model="email"
            type="email"
            required
            autocomplete="email"
            placeholder="you@example.com"
            class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none focus:ring-2 focus:ring-[#54713d] text-sm" />
        </div>

        <div v-if="mode !== 'magic'">
          <label class="block text-xs font-semibold mb-1.5 text-neutral-600 dark:text-neutral-300">{{ $t('auth.password_label') }}</label>
          <input
            v-model="password"
            type="password"
            required
            minlength="6"
            autocomplete="current-password"
            :placeholder="$t('auth.password_placeholder')"
            class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none focus:ring-2 focus:ring-[#54713d] text-sm" />
        </div>

        <div v-if="errorMsg" class="p-3 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-medium">
          {{ errorMsg }}
        </div>
        <div v-if="infoMsg" class="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
          {{ infoMsg }}
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full h-12 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white font-bold text-sm transition active:scale-[0.99] flex items-center justify-center gap-2">
          <UIcon v-if="loading" name="i-svg-spinners-90-ring-with-bg" size="20" />
          <span v-if="loading">{{ mode === 'register' ? 'Đang tạo tài khoản...' : mode === 'magic' ? 'Đang gửi liên kết...' : 'Đang đăng nhập...' }}</span>
          <span v-else>
            {{
              mode === 'login'
                ? $t('auth.submit_login')
                : mode === 'register'
                  ? accountRole === 'business'
                    ? $t('auth.submit_register_business')
                    : $t('auth.submit_register_traveler')
                  : $t('auth.submit_magic')
            }}
          </span>
        </button>
      </form>
    </div>
  </div>
</template>
