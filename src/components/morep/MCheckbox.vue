<script setup lang="ts">
defineOptions({ inheritAttrs: false });
// A labelled checkbox; 20 px box, brand when checked. Without a label pass `aria-label` (e.g. row selection).
defineProps<{ id?: string; label?: string; disabled?: boolean; indeterminate?: boolean }>();
const model = defineModel<boolean>({ default: false });
</script>

<template>
	<label
		class="inline-flex cursor-pointer items-center gap-2 text-body-list text-ink"
		:class="disabled ? 'cursor-not-allowed text-muted' : ''"
	>
		<input
			:id="id"
			v-model="model"
			type="checkbox"
			:disabled="disabled"
			:indeterminate="indeterminate"
			class="h-5 w-5 rounded-sm border-line-strong text-brand focus:ring-brand"
			v-bind="$attrs"
		/>
		<span v-if="label">{{ label }}</span>
	</label>
</template>
