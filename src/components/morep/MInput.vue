<script setup lang="ts">
import { computed, nextTick } from "vue";
import MIcon from "./MIcon.vue";
import { controlClasses, innerControl } from "./controlClasses";
import { currencySymbol, groupDigits } from "../../shared/format";

// Figma Field types Text, Amount, Quantity, Search and Scan. Amounts and quantities are kept as strings (the API's
// decimal strings), right-aligned with tabular figures; Amount shows the currency before the value.
const props = withDefaults(
	defineProps<{
		kind?: "text" | "amount" | "quantity" | "search" | "scan" | "email" | "password" | "datetime";
		id?: string;
		placeholder?: string;
		currency?: string;
		unit?: string;
		invalid?: boolean;
		disabled?: boolean;
		describedBy?: string;
		autocomplete?: string;
		inputmode?: "text" | "decimal" | "numeric" | "search" | "email";
	}>(),
	{ kind: "text" },
);
const model = defineModel<string>({ default: "" });
const numeric = computed(() => props.kind === "amount" || props.kind === "quantity");

// Amounts and quantities show thousands commas while typing; the model keeps the plain number ("1234567.5") the API
// takes. The caret stays after the same digit when a comma is added or removed.
const shownValue = computed(() => (numeric.value ? groupDigits(model.value) : model.value));
async function typed(event: Event) {
	const input = event.target as HTMLInputElement;
	if (!numeric.value) {
		model.value = input.value;
		return;
	}
	const caret = input.selectionStart ?? input.value.length;
	const before = input.value.slice(0, caret).replace(/,/g, "").length;
	model.value = input.value.replace(/,/g, "");
	await nextTick();
	input.value = shownValue.value;
	let position = 0;
	for (let seen = 0; position < input.value.length && seen < before; position++)
		if (input.value[position] !== ",") seen++;
	input.setSelectionRange?.(position, position);
}
const nativeType = computed(() =>
	props.kind === "email"
		? "email"
		: props.kind === "password"
			? "password"
			: props.kind === "search"
				? "search"
				: props.kind === "datetime"
					? "datetime-local"
					: "text",
);
</script>

<template>
	<div :class="controlClasses({ invalid, disabled, touch: kind === 'scan' })">
		<MIcon v-if="kind === 'search'" name="search" class="text-muted" />
		<MIcon v-if="kind === 'scan'" name="scan" :size="24" class="text-muted" />
		<span v-if="kind === 'amount'" class="text-muted">{{ currencySymbol(currency) }}</span>
		<input
			:id="id"
			:value="shownValue"
			:type="nativeType"
			:class="[innerControl, numeric ? 'tabular text-right' : '']"
			:placeholder="placeholder"
			:disabled="disabled"
			:aria-invalid="invalid || undefined"
			:aria-describedby="describedBy"
			:autocomplete="autocomplete"
			:inputmode="inputmode ?? (numeric ? 'decimal' : undefined)"
			@input="typed"
		/>
		<span v-if="unit" class="text-muted">{{ unit }}</span>
		<MIcon v-if="disabled" name="lock" :size="16" class="text-muted" />
		<slot name="suffix" />
	</div>
</template>
