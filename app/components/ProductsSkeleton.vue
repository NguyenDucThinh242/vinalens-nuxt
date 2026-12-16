<!--app/components/ProductsSkeleton.vue-->
<template>
  <div v-for="i in 16" :key="i">
    <div class="rounded-2xl overflow-hidden w-full pb-[128%] bg-neutral-200 dark:bg-neutral-800 skeleton"></div>
    <div class="grid gap-1.5 pt-2.5 pb-3 px-1">
      <div class="h-3.5 w-3/4 rounded bg-neutral-200/80 dark:bg-neutral-800/80 skeleton"></div>
      <div class="h-3 w-1/3 rounded bg-neutral-200/50 dark:bg-neutral-800/50 skeleton"></div>
    </div>
  </div>
</template>

<style lang="postcss">
.dark .skeleton {
  --skeleton-bg: #141414;
}

.skeleton {
  --skeleton-bg: #f5f5f5;
}

.skeleton {
  @apply relative overflow-hidden;
  &:before {
    @apply absolute w-full h-full;
    content: '';
    background: linear-gradient(110deg, rgba(0, 0, 0, 0) 25%, var(--skeleton-bg) 50%, rgba(0, 0, 0, 0) 75%);
    background-size: 400% 100%;
    animation: shimmer 4s infinite linear;
  }
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
