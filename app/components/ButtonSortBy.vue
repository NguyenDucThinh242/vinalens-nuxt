<!--app/components/ButtonSortBy.vue-->
<script setup>
const router = useRouter();
const route = useRoute();
const { t } = useI18n();

const selectedSort = ref(
  route.query.fieldby === 'TITLE'
    ? 'TITLE'
    : route.query.fieldby === 'REGION'
      ? 'REGION'
      : route.query.fieldby === 'DATE'
        ? 'NEWEST'
        : 'RANDOM'
);

const options = computed(() => [
  { value: 'RANDOM', label: t('filter.random') },
  { value: 'NEWEST', label: t('filter.newest') },
  { value: 'TITLE', label: t('filter.title_az') },
  { value: 'REGION', label: t('filter.region_az') },
]);

const setSort = (value) => {
  selectedSort.value = value;
  const query = { ...route.query };

  switch (value) {
    case 'NEWEST':
      query.orderby = 'DESC';
      query.fieldby = 'DATE';
      delete query.shuffle;
      break;
    case 'RANDOM':
      delete query.orderby;
      query.fieldby = 'RANDOM';
      query.shuffle = Date.now().toString().slice(-4);
      break;
    case 'TITLE':
      query.orderby = 'ASC';
      query.fieldby = 'TITLE';
      delete query.shuffle;
      break;
    case 'REGION':
      query.orderby = 'ASC';
      query.fieldby = 'REGION';
      delete query.shuffle;
      break;
  }
  router.push({ query });
  isDropdownVisible.value = false;
};

const isDropdownVisible = ref(false);
const dropdownRef = ref(null);

onClickOutside(dropdownRef, () => (isDropdownVisible.value = false));
</script>

<template>
  <div class="relative select-none" ref="dropdownRef" @keydown.escape="isDropdownVisible = false">
    <button
      type="button"
      @click="isDropdownVisible = !isDropdownVisible"
      :aria-expanded="isDropdownVisible"
      aria-haspopup="menu"
      :aria-label="$t('filter.sort_aria')"
      :title="$t('filter.sort_aria')"
      class="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d]"
      :class="{
        'bg-[#111111] text-white hover:bg-black dark:bg-white dark:text-[#111111] hover:dark:bg-neutral-200': isDropdownVisible,
        'bg-[#efefef] text-neutral-800 hover:bg-[#e2e2df] dark:bg-[#1e1e1e] dark:text-neutral-200 hover:dark:bg-[#2a2a2a]': !isDropdownVisible,
      }">
      <UIcon name="i-iconamoon-options-duotone" size="20" aria-hidden="true" />
    </button>
    <Transition name="dropdown">
      <div
        v-if="isDropdownVisible"
        role="menu"
        class="absolute top-full right-0 z-40 mt-2.5 w-56 max-w-[calc(100vw-24px)] rounded-2xl text-sm font-semibold bg-white dark:bg-[#262626] shadow-[0_8px_28px_rgba(0,0,0,.16)] border border-black/10 dark:border-white/10">
        <div class="p-1.5 space-y-0.5">
          <button
            v-for="option in options"
            :key="option.value"
            type="button"
            role="menuitemradio"
            :aria-checked="selectedSort === option.value"
            @click="setSort(option.value)"
            class="w-full text-left rounded-xl px-3 py-2.5 transition-colors hover:bg-[#f0f0ec] hover:dark:bg-[#3c3c3c] flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#54713d]">
            <span class="truncate">{{ option.label }}</span>
            <UIcon v-if="selectedSort === option.value" name="i-iconamoon-check-circle-1-fill" size="18" class="flex-shrink-0 text-[#54713d] dark:text-[#8fb573]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
