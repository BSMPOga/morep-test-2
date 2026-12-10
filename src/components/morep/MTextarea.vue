<script setup lang="ts">
// Multi-line text in the Morep field box.
defineProps<{
	id?: string;
	rows?: number;
	placeholder?: string;
	invalid?: boolean;
	disabled?: boolean;
	describedBy?: string;
}>();
const model = defineModel<string>({ default: "" });
</script>

<template>
	<textarea
		:id="id"
		v-model="model"
		:rows="rows ?? 3"
		:placeholder="placeholder"
		:disabled="disabled"
		:aria-invalid="invalid || undefined"
		:aria-describedby="describedBy"
		class="w-full rounded-sm border px-2 py-2 text-body placeholder:text-muted focus:outline-none"
		:class="
			disabled
				? 'border-line bg-surface-100 text-muted'
				: invalid
					? 'border-danger bg-surface-0 text-ink ring-1 ring-danger'
					: 'border-line-strong bg-surface-0 text-ink focus:border-brand focus:ring-1 focus:ring-brand'
		"
	/>
</template>
