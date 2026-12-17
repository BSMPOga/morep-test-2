<script setup lang="ts">
import MIcon from "./MIcon.vue";
import { controlClasses, innerControl } from "./controlClasses";

// Figma Field type Select: a native select (keyboard and screen readers for free) in the Morep box.
export interface SelectOption {
	value: string;
	label: string;
	disabled?: boolean;
}
defineProps<{
	id?: string;
	options: SelectOption[];
	placeholder?: string;
	invalid?: boolean;
	disabled?: boolean;
	describedBy?: string;
	// A required select keeps its placeholder unpickable; an optional one can go back to blank.
	required?: boolean;
}>();
const model = defineModel<string>({ default: "" });
</script>

<template>
	<div :class="controlClasses({ invalid, disabled })" class="relative">
		<select
			:id="id"
			v-model="model"
			:class="innerControl"
			class="cursor-pointer appearance-none bg-none pr-6"
			:disabled="disabled"
			:aria-invalid="invalid || undefined"
			:aria-describedby="describedBy"
		>
			<option v-if="placeholder" value="" :disabled="required">{{ placeholder }}</option>
			<option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
				{{ option.label }}
			</option>
		</select>
		<MIcon
			:name="disabled ? 'lock' : 'chevron_down'"
			:size="disabled ? 16 : 20"
			class="pointer-events-none absolute right-2 text-muted"
		/>
	</div>
</template>
