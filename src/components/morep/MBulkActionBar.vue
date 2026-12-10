<script setup lang="ts">
// PT-14: with rows selected, a sticky action bar shows the count and the bulk actions.
defineProps<{ count: number; noun?: string }>();
defineEmits<{ clear: [] }>();
</script>

<template>
	<div
		v-if="count > 0"
		class="sticky bottom-0 z-10 flex items-center gap-4 rounded-md border border-line bg-surface-0 p-2 shadow-overlay"
		role="region"
		aria-label="Bulk actions"
	>
		<p class="text-label text-ink">{{ count }} {{ noun ?? "selected" }}</p>
		<div class="flex flex-1 flex-wrap gap-2"><slot /></div>
		<button type="button" class="text-label text-brand hover:underline" @click="$emit('clear')">Clear</button>
	</div>
</template>
