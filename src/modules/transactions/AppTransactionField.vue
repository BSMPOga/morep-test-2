<script setup lang="ts">
import { computed } from "vue";
import type { Field } from "../masters/definitions";
import { MCheckbox, MDateInput, MInput, MLinkField, MSelect, MTextarea } from "../../components/morep";

const props = defineProps<{
	field: Field;
	id?: string;
	disabled?: boolean;
	invalid?: boolean;
	describedBy?: string;
	bare?: boolean;
	currency?: string;
	ariaLabel?: string;
}>();
const model = defineModel<unknown>();
const text = computed({
	get: () => (model.value == null ? "" : String(model.value)),
	set: (value: string) => (model.value = value),
});
const checked = computed({
	get: () => Boolean(model.value),
	set: (value: boolean) => (model.value = value),
});
const moment = computed({
	get: () => {
		if (!model.value) return "";
		const value = new Date(String(model.value));
		if (Number.isNaN(value.getTime())) return String(model.value).slice(0, 16);
		return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
	},
	set: (value: string) => (model.value = value ? new Date(value).toISOString() : ""),
});
const options = computed(
	() => props.field.choices ?? (props.field.options ?? []).map((value) => ({ value, label: value })),
);
const inputKind = computed(() => {
	if (
		[
			"rate",
			"amount",
			"debit",
			"credit",
			"taxAmount",
			"valueOfGoods",
			"shipmentAmount",
			"applicableCharges",
			"totalDebit",
			"totalCredit",
		].includes(props.field.key)
	)
		return "amount";
	if (props.field.type === "decimal" || props.field.type === "int") return "quantity";
	return "text";
});
</script>

<template>
	<label v-if="bare" :for="id" class="sr-only">{{ ariaLabel ?? field.label }}</label>
	<MLinkField
		v-if="field.type === 'link' && field.link"
		v-model="text"
		:required="field.required"
		:doctype="field.link"
		:pick="field.pick"
		:id="id"
		:placeholder="`Select ${field.label.toLowerCase()}`"
		:invalid="invalid"
		:disabled="disabled"
		:described-by="describedBy"
	/>
	<MInput
		v-else-if="field.type === 'link'"
		:id="id"
		v-model="text"
		:disabled="true"
		:placeholder="field.linkBy ? 'Choose a type first' : undefined"
		:invalid="invalid"
		:described-by="describedBy"
	/>
	<MSelect
		v-else-if="field.type === 'select'"
		:id="id"
		v-model="text"
		:options="options"
		placeholder="Select option"
		:required="field.required"
		:invalid="invalid"
		:disabled="disabled"
		:described-by="describedBy"
	/>
	<div v-else-if="field.type === 'radio'" class="flex flex-wrap gap-x-5 gap-y-2">
		<label
			v-for="option in options"
			:key="option.value"
			class="flex items-center gap-2 text-body"
			:class="disabled ? 'cursor-not-allowed text-muted' : 'cursor-pointer text-ink'"
		>
			<input :id="option.value === text ? id : undefined" v-model="text" type="radio" :value="option.value" :disabled="disabled" :aria-invalid="invalid || undefined" :aria-describedby="describedBy" />
			{{ option.label }}
		</label>
	</div>
	<MDateInput
		v-else-if="field.type === 'date'"
		:id="id"
		v-model="text"
		:invalid="invalid"
		:disabled="disabled"
		:described-by="describedBy"
	/>
	<MInput
		v-else-if="field.type === 'datetime'"
		:id="id"
		v-model="moment"
		kind="datetime"
		:invalid="invalid"
		:disabled="disabled || field.readOnly"
		:described-by="describedBy"
	/>
	<MCheckbox
		v-else-if="field.type === 'check'"
		:id="id"
		v-model="checked"
		:disabled="disabled"
		:aria-label="bare ? (ariaLabel ?? field.label) : undefined"
		:aria-invalid="invalid || undefined"
		:aria-describedby="describedBy"
	/>
	<MTextarea
		v-else-if="field.type === 'text'"
		:id="id"
		v-model="text"
		:invalid="invalid"
		:disabled="disabled"
		:described-by="describedBy"
	/>
	<MInput
		v-else
		:id="id"
		v-model="text"
		:kind="inputKind"
		:currency="inputKind === 'amount' ? currency : undefined"
		:inputmode="field.type === 'decimal' || field.type === 'int' ? 'decimal' : undefined"
		:invalid="invalid"
		:disabled="disabled || field.readOnly"
		:described-by="describedBy"
	/>
</template>
