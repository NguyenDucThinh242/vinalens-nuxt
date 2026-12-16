<!--app/pages/login.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import type { VinaAccountRole } from '~/composables/useAccountRole';

useHead({ title: 'Đăng nhập & Đăng ký' });

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const session = useSupabaseSession();
const redirectInfo = useSupabaseCookieRedirect();
const localePath = useLocalePath();

const mode = ref<'login' | 'register' | 'magic'>('login');
const accountRole = ref<VinaAccountRole>('tourist');
const rolePickedExplicitly = ref(false);
const email = ref('');
const password = ref('');
const displayName = ref('');
const loading = ref(false);
const errorMsg = ref('');
const infoMsg = ref('');

const selectRole = (role: VinaAccountRole) => {
  accountRole.value = role;
  rolePickedExplicitly.value = true;
};

const finishRedirect = () => {
  const path = redirectInfo.pluck();
  return navigateTo(path || localePath('/'));
};

watch(
  () => user.value || session.value?.user,
  (u) => {
    if (u) finishRedirect();
  },
  { immediate: true }
);

const handleSubmit = async () => {
  errorMsg.value = '';
  infoMsg.value = '';
  loading.value = true;

  try {
    if (mode.value === 'login') {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.value.trim(),
        password: password.value,
      });
      if (error) throw error;

      const existingRole = data.user?.user_metadata?.account_type;
      if (rolePickedExplicitly.value || !existingRole) {
        await supabase.auth.updateUser({
          data: { account_type: accountRole.value },
        });
      }

      push.success(
        `Đăng nhập thành công (${(rolePickedExplicitly.value ? accountRole.value : existingRole || accountRole.value) === 'business' ? 'Doanh nghiệp' : 'Khách du lịch'})!`
      );
      await finishRedirect();
    } else if (mode.value === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email: email.value.trim(),
        password: password.value,
        options: {
          emailRedirectTo: `${window.location.origin}/confirm`,
          data: {
            display_name: displayName.value.trim() || email.value.split('@')[0],
            account_type: accountRole.value,
          },
        },
      });
      if (error) throw error;

      if (data.session) {
        push.success(`Tạo tài khoản ${accountRole.value === 'business' ? 'Doanh nghiệp' : 'Khách du lịch'} thành công!`);
        await finishRedirect();
      } else {
        infoMsg.value = 'Đã gửi email xác nhận! Hãy kiểm tra hộp thư của bạn và bấm vào liên kết để kích hoạt tài khoản.';
      }
    } else {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.value.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/confirm`,
          data: {
            account_type: accountRole.value,
          },
        },
      });
      if (error) throw error;
      infoMsg.value = 'Đã gửi liên kết đăng nhập nhanh (Magic Link) tới email của bạn!';
    }
  } catch (err: any) {
    errorMsg.value = err?.message || 'Đã xảy ra lỗi xác thực, vui lòng thử lại.';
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
          Chào mừng đến <span class="text-[#54713d] dark:text-[#8fb573]">VINALENS</span>
        </h1>
        <p class="text-sm text-[#5f5f5f] dark:text-[#a3a3a3] mt-1">
          Chọn đúng loại tài khoản Khách du lịch hoặc Doanh nghiệp để trải nghiệm
        </p>
      </div>

      <!-- Chọn loại tài khoản: Khách du lịch vs Doanh nghiệp -->
      <div class="mb-5 space-y-2">
        <div class="text-xs font-bold text-neutral-700 dark:text-neutral-300">Bạn đăng nhập / đăng ký với vai trò:</div>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            @click="selectRole('tourist')"
            :class="[
              'text-left p-3 rounded-2xl border transition active:scale-[0.99]',
              accountRole === 'tourist'
                ? 'border-[#54713d] bg-[#54713d]/10 dark:bg-[#54713d]/25 ring-2 ring-[#54713d]/25'
                : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600',
            ]">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-extrabold text-neutral-900 dark:text-white">Khách du lịch</span>
              <span v-if="accountRole === 'tourist'" class="w-2 h-2 rounded-full bg-[#54713d] dark:bg-[#fbe454]"></span>
            </div>
            <p class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 leading-snug">
              Xem ảnh, lưu &amp; bình luận (không đăng content)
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
              <span class="text-xs font-extrabold text-neutral-900 dark:text-white">Doanh nghiệp</span>
              <span v-if="accountRole === 'business'" class="w-2 h-2 rounded-full bg-[#54713d] dark:bg-[#fbe454]"></span>
            </div>
            <p class="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 leading-snug">
              SME / Brand được đăng bài &amp; hợp tác B2B
            </p>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-neutral-100 dark:bg-neutral-800 mb-5 text-xs font-semibold">
        <button
          type="button"
          @click="mode = 'login'; errorMsg = ''; infoMsg = ''"
          :class="['py-2 rounded-full transition', mode === 'login' ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'text-neutral-600 dark:text-neutral-300']">
          Đăng nhập
        </button>
        <button
          type="button"
          @click="mode = 'register'; errorMsg = ''; infoMsg = ''"
          :class="['py-2 rounded-full transition', mode === 'register' ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'text-neutral-600 dark:text-neutral-300']">
          Đăng ký
        </button>
        <button
          type="button"
          @click="mode = 'magic'; errorMsg = ''; infoMsg = ''"
          :class="['py-2 rounded-full transition', mode === 'magic' ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm' : 'text-neutral-600 dark:text-neutral-300']">
          Magic Link
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div v-if="mode === 'register'">
          <label class="block text-xs font-semibold mb-1.5 text-neutral-600 dark:text-neutral-300">
            {{ accountRole === 'business' ? 'Tên Doanh nghiệp / Thương hiệu' : 'Tên hiển thị' }}
          </label>
          <input
            v-model="displayName"
            type="text"
            :placeholder="accountRole === 'business' ? 'Ví dụ: Làng gốm Mộc An' : 'Ví dụ: Minh Anh'"
            class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none focus:ring-2 focus:ring-[#54713d] text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold mb-1.5 text-neutral-600 dark:text-neutral-300">Email</label>
          <input
            v-model="email"
            type="email"
            required
            autocomplete="email"
            placeholder="you@example.com"
            class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 outline-none focus:ring-2 focus:ring-[#54713d] text-sm" />
        </div>

        <div v-if="mode !== 'magic'">
          <label class="block text-xs font-semibold mb-1.5 text-neutral-600 dark:text-neutral-300">Mật khẩu</label>
          <input
            v-model="password"
            type="password"
            required
            minlength="6"
            autocomplete="current-password"
            placeholder="Tối thiểu 6 ký tự"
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
          <span v-else>
            {{
              mode === 'login'
                ? `Đăng nhập (${accountRole === 'business' ? 'Doanh nghiệp' : 'Khách du lịch'})`
                : mode === 'register'
                  ? `Tạo tài khoản ${accountRole === 'business' ? 'Doanh nghiệp' : 'Khách du lịch'}`
                  : 'Gửi Magic Link'
            }}
          </span>
        </button>
      </form>
    </div>
  </div>
</template>
