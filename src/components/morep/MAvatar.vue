<script setup lang="ts">
defineProps<{ initials: string; size?: "md" | "sm" }>();
</script>

<template>
	<span
		class="inline-flex shrink-0 items-center justify-center rounded-full bg-navy text-label text-surface-0"
		:class="size === 'sm' ? 'h-8 w-8' : 'h-control w-10'"
		aria-hidden="true"
		>{{ initials }}</span
	>
</template>
