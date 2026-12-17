<!--app/pages/business/onboarding.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { VIETNAM_REGIONS } from '~/data/vietnamRegions';
import { useAccountRole } from '~/composables/useAccountRole';

const { t } = useI18n();
const localePath = useLocalePath();
const { canPublish, userId } = useAccountRole();

useHead(() => ({
  title: t('business.onboarding_title'),
}));

const allProvinces = computed(() =>
  VIETNAM_REGIONS.flatMap((r) => r.provinces.map((p) => ({ province: p.name, region: r.name })))
);

const name = ref('');
const sector = ref('Resort & Lưu trú');
const province = ref('Đà Nẵng');
const region = ref('Nam Trung Bộ & Tây Nguyên');
const address = ref('');
const nearbyArea = ref('');
const description = ref('');
const coverUrl = ref('');
const logoUrl = ref('');
const contactPhone = ref('');
const contactEmail = ref('');
const websiteUrl = ref('');
const amenitiesText = ref('Wi-Fi miễn phí, Hướng dẫn viên bản địa');
const firstOfferName = ref('');
const firstOfferPrice = ref<number | undefined>(undefined);
const firstOfferUnit = ref('gói');

const submitting = ref(false);
const errorMsg = ref('');

watch(province, (val) => {
  const hit = allProvinces.value.find((i) => i.province === val);
  if (hit) region.value = hit.region;
});

const handleSubmit = async () => {
  errorMsg.value = '';
  if (!userId.value) {
    await navigateTo(localePath('/login'));
    return;
  }
  if (!canPublish.value) {
    errorMsg.value = t('business.only_business_onboarding');
    return;
  }
  if (!name.value.trim()) {
    errorMsg.value = 'Vui lòng nhập tên doanh nghiệp.';
    return;
  }

  submitting.value = true;
  try {
    const amenities = amenitiesText.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const offerings = firstOfferName.value.trim()
      ? [
          {
            name: firstOfferName.value.trim(),
            price: Number(firstOfferPrice.value || 0),
            unit: firstOfferUnit.value.trim() || 'gói',
          },
        ]
      : [];

    const res: any = await $fetch('/api/businesses/onboarding', {
      method: 'POST',
      body: {
        name: name.value.trim(),
        sector: sector.value,
        province: province.value,
        region: region.value,
        address: address.value.trim(),
        nearby_area: nearbyArea.value.trim(),
        description: description.value.trim(),
        cover_url: coverUrl.value.trim(),
        logo_url: logoUrl.value.trim(),
        gallery: coverUrl.value.trim() ? [coverUrl.value.trim()] : [],
        contact_phone: contactPhone.value.trim(),
        contact_email: contactEmail.value.trim(),
        website_url: websiteUrl.value.trim(),
        amenities,
        offerings,
      },
    });

    push.success(t('business.onboarding_success'));
    await navigateTo(localePath(`/business/${res.business.slug}`));
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || err?.message || 'Không thể tạo hồ sơ doanh nghiệp.';
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div class="max-w-4xl mx-auto px-3 sm:px-6 py-6 space-y-6">
    <div
      v-if="!canPublish"
      class="rounded-[32px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-8 text-center space-y-4">
      <span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-xs font-bold">
        {{ $t('manage_posts.restricted_badge') }}
      </span>
      <h1 class="text-2xl font-black text-neutral-900 dark:text-white">{{ $t('business.onboarding_title') }}</h1>
      <p class="text-sm text-neutral-600 dark:text-neutral-400">{{ $t('business.only_business_onboarding') }}</p>
      <NuxtLink :to="localePath('/business')" class="inline-block px-5 py-2.5 rounded-full bg-[#54713d] text-white text-xs font-bold">
        ← {{ $t('general.go_back') }}
      </NuxtLink>
    </div>

    <div
      v-else
      class="rounded-[32px] bg-white dark:bg-[#181818] border border-black/[0.08] dark:border-white/10 p-6 sm:p-8 shadow-sm space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="inline-block px-3 py-1 rounded-full bg-[#54713d]/15 text-[#54713d] dark:text-[#fbe454] text-[11px] font-black uppercase tracking-wider mb-1.5">
            {{ $t('business.status_pending') }}
          </span>
          <h1 class="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white">{{ $t('business.onboarding_title') }}</h1>
          <p class="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">{{ $t('business.onboarding_desc') }}</p>
        </div>
        <NuxtLink :to="localePath('/business')" class="px-4 py-2 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-bold">
          ← {{ $t('general.go_back') }}
        </NuxtLink>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_name') }} *</label>
            <input v-model="name" type="text" required placeholder="Tên thương hiệu / resort / làng nghề..." class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_sector') }}</label>
            <select v-model="sector" class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none">
              <option value="Resort & Lưu trú">Resort &amp; Lưu trú</option>
              <option value="Làng nghề & Thủ công">Làng nghề &amp; Thủ công</option>
              <option value="Tour & Trải nghiệm">Tour &amp; Trải nghiệm</option>
              <option value="Văn hoá & Đặc sản">Văn hoá &amp; Đặc sản</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_province') }} *</label>
            <select v-model="province" class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none">
              <option v-for="item in allProvinces" :key="item.province" :value="item.province">{{ item.province }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_address') }}</label>
            <input v-model="address" type="text" placeholder="Địa chỉ cụ thể..." class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_intro') }}</label>
          <textarea v-model="description" rows="4" placeholder="Giới thiệu câu chuyện, giá trị bản địa và trải nghiệm..." class="w-full p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none"></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold mb-1.5">URL Ảnh bìa</label>
            <input v-model="coverUrl" type="url" placeholder="https://..." class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1.5">URL Logo</label>
            <input v-model="logoUrl" type="url" placeholder="https://..." class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input v-model="contactPhone" type="text" placeholder="SĐT / Zalo liên hệ" class="h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          <input v-model="contactEmail" type="email" placeholder="Email liên hệ" class="h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
          <input v-model="websiteUrl" type="url" placeholder="Website / Booking link" class="h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
        </div>

        <div>
          <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_nearby') }}</label>
          <input v-model="nearbyArea" type="text" placeholder="Ví dụ: Cách Phố cổ Hội An 10 phút, gần bến thuyền..." class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
        </div>

        <div>
          <label class="block text-xs font-bold mb-1.5">{{ $t('business.field_amenities') }}</label>
          <input v-model="amenitiesText" type="text" placeholder="Ngăn cách bởi dấu phẩy..." class="w-full h-11 px-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-sm outline-none" />
        </div>

        <div class="rounded-2xl bg-[#f7f6f1] dark:bg-neutral-800/70 p-4 space-y-3">
          <div class="text-xs font-extrabold uppercase tracking-wider text-[#54713d] dark:text-[#fbe454]">
            {{ $t('business.first_offering_optional') }}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input v-model="firstOfferName" type="text" placeholder="Tên dịch vụ / phòng / tour" class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs outline-none" />
            <input v-model="firstOfferPrice" type="number" min="0" placeholder="Giá (VNĐ)" class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs outline-none" />
            <input v-model="firstOfferUnit" type="text" placeholder="Đơn vị (đêm / người / gói)" class="h-10 px-3.5 rounded-xl bg-white dark:bg-neutral-900 text-xs outline-none" />
          </div>
        </div>

        <div v-if="errorMsg" class="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-xs font-semibold">
          {{ errorMsg }}
        </div>

        <button
          type="submit"
          :disabled="submitting"
          class="w-full h-12 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white font-extrabold text-sm transition">
          {{ submitting ? $t('general.loading') : $t('business.submit_onboarding') }}
        </button>
      </form>
    </div>
  </div>
</template>
