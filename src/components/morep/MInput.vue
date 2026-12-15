<script setup lang="ts">
import { computed } from "vue";
import MIcon from "./MIcon.vue";
import { controlClasses, innerControl } from "./controlClasses";
import { currencySymbol } from "../../shared/format";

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
			v-model="model"
			:type="nativeType"
			:class="[innerControl, numeric ? 'tabular text-right' : '']"
			:placeholder="placeholder"
			:disabled="disabled"
			:aria-invalid="invalid || undefined"
			:aria-describedby="describedBy"
			:autocomplete="autocomplete"
			:inputmode="inputmode ?? (numeric ? 'decimal' : undefined)"
		/>
		<span v-if="unit" class="text-muted">{{ unit }}</span>
		<MIcon v-if="disabled" name="lock" :size="16" class="text-muted" />
		<slot name="suffix" />
	</div>
</template>
