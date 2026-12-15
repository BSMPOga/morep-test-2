<script setup lang="ts">
import { computed } from "vue";
import { ICONS, type IconName } from "./icons";

// Morep outline icon (D-06): 20 px on desktop, 24 px on phone, 16 px in chips. Decorative unless `label` is given.
const props = withDefaults(defineProps<{ name: IconName; size?: 16 | 20 | 24; label?: string }>(), {
	size: 20,
});
const paths = computed(() => ICONS[props.name]);
</script>

<template>
	<svg
		:width="size"
		:height="size"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.5"
		stroke-linecap="round"
		stroke-linejoin="round"
		class="shrink-0"
		:role="label ? 'img' : undefined"
		:aria-label="label"
		:aria-hidden="label ? undefined : 'true'"
		:data-icon="name"
	>
		<path v-for="(d, i) in paths" :key="i" :d="d" />
	</svg>
</template>
