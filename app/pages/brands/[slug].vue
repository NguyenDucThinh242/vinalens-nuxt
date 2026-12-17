<script setup lang="ts">
const route = useRoute();
const localePath = useLocalePath();
await navigateTo(localePath(`/business/${route.params.slug}`), { replace: true });
</script>
<template><div /></template>
