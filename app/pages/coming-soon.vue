<script setup lang="ts">
const localePath = useLocalePath();
const { t } = useI18n();

useHead(() => ({
  title: t('coming_soon.title'),
}));
</script>

<template>
  <div class="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10">
    <div class="max-w-lg w-full rounded-[32px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-8 sm:p-10 text-center space-y-4 shadow-sm">
      <span class="inline-block px-3.5 py-1 rounded-full bg-[#fbe454] text-[#1c2b12] text-xs font-black uppercase tracking-wider">
        {{ $t('coming_soon.badge') }}
      </span>
      <h1 class="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white">
        {{ $t('coming_soon.title') }}
      </h1>
      <p class="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
        {{ $t('coming_soon.desc') }}
      </p>
      <div class="pt-2">
        <NuxtLink
          :to="localePath('/')"
          class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#54713d] hover:bg-[#435c30] text-white text-xs sm:text-sm font-bold transition">
          ← {{ $t('general.go_back') }}
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
