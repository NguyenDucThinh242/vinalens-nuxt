<!--app/pages/confirm.vue-->
<script setup lang="ts">
const user = useSupabaseUser();
const session = useSupabaseSession();
const redirectInfo = useSupabaseCookieRedirect();
const localePath = useLocalePath();

watch(
  () => user.value || session.value?.user,
  (currentUser) => {
    if (currentUser) {
      const path = redirectInfo.pluck();
      navigateTo(path || localePath('/'));
    }
  },
  { immediate: true }
);
</script>

<template>
  <div class="min-h-[calc(100vh-140px)] flex flex-col items-center justify-center gap-4 p-6 text-center">
    <UIcon name="i-svg-spinners-8-dots-rotate" size="36" class="text-alizarin-crimson-700" />
    <p class="text-sm font-semibold text-neutral-600 dark:text-neutral-300">Đang xác thực tài khoản VINALENS...</p>
  </div>
</template>
