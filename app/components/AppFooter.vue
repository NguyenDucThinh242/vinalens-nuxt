<!--app/components/AppFooter.vue-->
<script setup>
const config = useRuntimeConfig();
const colorMode = useColorMode();
const localePath = useLocalePath();
const { locale, locales, setLocale } = useI18n();
const router = useRouter();
const route = useRoute();
const switchLocalePath = useSwitchLocalePath();

const isOpen = ref(false);
const dropdownRef = ref();

const toggleDark = () => {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark';
};

const colorModeIcon = computed(() =>
  colorMode.preference === 'dark' ? 'i-iconamoon-mode-dark-fill' : 'i-iconamoon-mode-light-fill'
);

onClickOutside(dropdownRef, () => (isOpen.value = false));

const currentLocale = computed(() => locales.value.find((l) => l.code === locale.value));

const chooseLocale = async (code) => {
  const targetPath = switchLocalePath(code);
  await setLocale(code);
  if (targetPath) {
    await router.push({ path: targetPath, query: route.query, hash: route.hash });
  }
  isOpen.value = false;
};
</script>

<template>
  <footer class="mt-10 border-t border-[#181916]/[0.08] dark:border-white/[0.08] bg-[#f6f5ef]/70 dark:bg-[#141713]/80 px-4 sm:px-6 lg:px-8 py-6 pb-8 md:pb-6 text-[13px] text-[#5e6057] dark:text-[#a3a69c]">
    <div class="max-w-screen-2xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 text-center md:text-left">
      <div class="space-y-2 min-w-0">
        <div class="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-2 text-xs font-semibold text-[#181916] dark:text-[#f4f4ef]">
          <NuxtLink :to="localePath('/')" class="hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            {{ $t('tabs.for_you') }}
          </NuxtLink>
          <NuxtLink :to="localePath('/lens')" class="hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            {{ $t('nav.lens') }}
          </NuxtLink>
          <NuxtLink :to="localePath('/lens?view=ninh-binh-3d')" class="hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            Ninh Bình 3D
          </NuxtLink>
          <NuxtLink :to="localePath('/business')" class="hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            SMEs Đối tác
          </NuxtLink>
          <NuxtLink :to="localePath('/b2b')" class="hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            For Brands · B2B
          </NuxtLink>
          <NuxtLink :to="localePath('/b2b/showcase')" class="hover:text-[#4e6b38] dark:hover:text-[#fbe454] transition-colors">
            Demo Sản phẩm
          </NuxtLink>
        </div>
        <div class="text-xs text-[#5e6057] dark:text-[#a3a69c]">
          <span class="font-semibold text-[#181916] dark:text-neutral-200">VINALENS v{{ config.public.version }}</span>
          · {{ $t('footer.developed_by_author', { author: $t('footer.author_org') }) }}
        </div>
      </div>

      <div class="flex flex-none items-center justify-center md:justify-end gap-2.5">
        <div v-if="locales?.length > 1" class="relative" ref="dropdownRef">
          <button
            type="button"
            @click="isOpen = !isOpen"
            :aria-expanded="isOpen"
            aria-haspopup="listbox"
            class="vl-btn flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold bg-white dark:bg-[#1c201b] border border-[#181916]/[0.09] dark:border-white/10 text-[#181916] dark:text-neutral-200 hover:border-[#4e6b38]/50">
            <span>{{ currentLocale?.name }}</span>
          </button>

          <Transition name="dropdown">
            <div
              v-if="isOpen"
              class="absolute bottom-full right-0 z-20 mb-2.5 rounded-2xl bg-white dark:bg-[#1c201b] border border-[#181916]/10 dark:border-white/10 shadow-xl"
              role="listbox">
              <ul class="p-1.5 text-xs font-semibold w-40">
                <li
                  v-for="item in locales"
                  :key="item.code || item.name"
                  @click="chooseLocale(item.code)"
                  class="cursor-pointer rounded-xl px-3 py-2 transition-colors hover:bg-[#f3f2ec] dark:hover:bg-white/10 text-[#181916] dark:text-white flex items-center justify-between"
                  role="option"
                  :aria-selected="locale === item.code"
                  tabindex="0"
                  @keydown.enter.prevent="chooseLocale(item.code)">
                  <span class="truncate">{{ item.name }}</span>
                  <UIcon v-if="locale === item.code" name="i-iconamoon-check-circle-1-fill" size="16" class="text-[#4e6b38] dark:text-[#fbe454]" />
                </li>
              </ul>
            </div>
          </Transition>
        </div>

        <button
          type="button"
          @click="toggleDark"
          class="vl-btn flex h-8.5 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold bg-white dark:bg-[#1c201b] border border-[#181916]/[0.09] dark:border-white/10 text-[#181916] dark:text-neutral-200 hover:border-[#4e6b38]/50">
          <UIcon :name="colorModeIcon" size="15" />
          <span class="capitalize leading-none">
            {{ $t('theme.' + colorMode.preference) }}
          </span>
        </button>
      </div>
    </div>
  </footer>
</template>
