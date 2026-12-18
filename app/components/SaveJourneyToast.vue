<script setup lang="ts">
const { saveToast, dismissSaveToast } = useWishlist();
const localePath = useLocalePath();
const { locale } = useI18n();
</script>

<template>
  <Transition name="journey-toast">
    <div
      v-if="saveToast.visible"
      role="status"
      aria-live="polite"
      class="fixed bottom-[84px] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-24px)] max-w-[460px] pointer-events-auto">
      <div
        class="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#162412]/95 text-white border border-[#fbe454]/40 shadow-[0_14px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
        <div class="w-9 h-9 rounded-xl bg-[#fbe454]/15 border border-[#fbe454]/40 flex items-center justify-center flex-shrink-0">
          <UIcon name="i-lucide-map-pin" class="w-4 h-4 text-[#fbe454]" />
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-xs sm:text-[13px] font-bold leading-snug truncate">
            {{
              locale === 'en'
                ? `Pinned to ${saveToast.provinceName}`
                : `Đã ghim vào ${saveToast.provinceName}`
            }}
          </div>
          <div class="text-[11px] text-white/75 mt-0.5 truncate">
            {{
              locale === 'en'
                ? `${saveToast.provinceCount} saved here · ${saveToast.totalProvinces}/34 provinces`
                : `${saveToast.provinceCount} điểm đã lưu · ${saveToast.totalProvinces}/34 tỉnh`
            }}
          </div>
        </div>
        <NuxtLink
          :to="localePath('/favorites')"
          @click="dismissSaveToast"
          class="flex-shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#fbe454] text-[#162412] text-[11px] font-extrabold hover:brightness-95 transition whitespace-nowrap">
          <span>{{ locale === 'en' ? 'Journey Map' : 'Xem Bản đồ' }}</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <button
          type="button"
          @click="dismissSaveToast"
          :aria-label="locale === 'en' ? 'Dismiss' : 'Đóng'"
          class="p-1 text-white/55 hover:text-white transition flex-shrink-0">
          <UIcon name="i-lucide-x" class="w-4 h-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.journey-toast-enter-active {
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease;
}
.journey-toast-leave-active {
  transition: transform 180ms ease, opacity 180ms ease;
}
.journey-toast-enter-from,
.journey-toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 16px) scale(0.96);
}
.journey-toast-enter-to,
.journey-toast-leave-from {
  opacity: 1;
  transform: translate(-50%, 0) scale(1);
}
</style>
