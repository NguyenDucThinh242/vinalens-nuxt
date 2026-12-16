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
};

const isDropdownVisible = ref(false);
const dropdownRef = ref(null);

onClickOutside(dropdownRef, () => (isDropdownVisible.value = false));
</script>

<template>
  <div class="relative cursor-pointer select-none items-center justify-center text-base font-semibold" ref="dropdownRef" @click="isDropdownVisible = !isDropdownVisible">
    <div
      class="box-border flex items-center rounded-full p-3.5 transition-all active:scale-95"
      :class="{
        'bg-black text-white hover:bg-black dark:bg-white dark:text-black hover:dark:bg-white': isDropdownVisible,
        'bg-[#efefef] hover:bg-[#e2e2e2] dark:bg-[#262626] hover:dark:bg-[#333]': !isDropdownVisible,
      }">
      <UIcon name="i-iconamoon-options-duotone" size="22" />
    </div>
    <Transition name="dropdown">
      <div
        v-if="isDropdownVisible"
        class="absolute top-full right-0 z-20 mt-3 lg:mt-[18px] rounded-2xl text-sm font-semibold bg-white dark:bg-[#262626] shadow-[0_4px_20px_rgba(0,0,0,.14)] border border-black/5 dark:border-white/10">
        <div class="m-2 w-56">
          <div
            v-for="(option, i) in options"
            :key="i"
            @click="setSort(option.value)"
            class="rounded-[10px] px-3 py-2.5 transition-all duration-200 hover:bg-[#e9e9e9] hover:dark:bg-[#3c3c3c]">
            <div class="flex items-center justify-between gap-2">
              <div class="w-full">{{ option.label }}</div>
              <UIcon v-if="selectedSort === option.value" name="i-iconamoon-check-circle-1-fill" size="20" class="flex-shrink-0" />
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
