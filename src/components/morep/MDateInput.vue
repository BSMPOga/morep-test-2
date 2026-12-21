<script setup lang="ts">
import { ref, watch } from "vue";
import MIcon from "./MIcon.vue";
import { controlClasses, innerControl } from "./controlClasses";
import { formatDate, parseDate } from "../../shared/format";

// Figma Field type Date. Shows "11 Dec 2026" (D-25: always with the year) and keeps an ISO day ("2026-12-11") as
// the value. Typing a date works; the calendar button opens the browser's date picker.
const props = defineProps<{
	id?: string;
	invalid?: boolean;
	disabled?: boolean;
	describedBy?: string;
	min?: string;
	max?: string;
}>();
const model = defineModel<string>({ default: "" });
const text = ref(formatDate(model.value));
const picker = ref<HTMLInputElement | null>(null);
const bad = ref(false);

watch(model, (value) => {
	if (parseDate(text.value) !== value) text.value = formatDate(value);
});

function commit() {
	if (!text.value.trim()) {
		model.value = "";
		bad.value = false;
		return;
	}
	const iso = parseDate(text.value);
	bad.value = iso === null;
	if (iso) {
		model.value = iso;
		text.value = formatDate(iso);
	}
}

function openPicker() {
	const el = picker.value;
	if (!el) return;
	if (typeof el.showPicker === "function") el.showPicker();
	else el.click();
}
</script>

<template>
	<div :class="['relative w-full max-w-40', controlClasses({ invalid: invalid || bad, disabled })]">
		<input
			:id="id"
			v-model="text"
			type="text"
			:class="innerControl"
			placeholder="Pick a date"
			:disabled="disabled"
			:aria-invalid="invalid || bad || undefined"
			:aria-describedby="describedBy"
			@blur="commit"
			@keydown.enter.prevent="commit"
		/>
		<input
			ref="picker"
			v-model="model"
			type="date"
			class="absolute right-0 top-0 h-full w-8 opacity-0"
			tabindex="-1"
			aria-hidden="true"
			:min="min"
			:max="max"
			:disabled="disabled"
		/>
		<button
			v-if="!disabled"
			type="button"
			class="text-muted hover:text-brand"
			:aria-label="'Choose a date'"
			@click="openPicker"
		>
			<MIcon name="calendar" />
		</button>
		<MIcon v-else name="lock" :size="16" class="text-muted" />
	</div>
</template>
