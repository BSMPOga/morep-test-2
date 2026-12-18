<script setup lang="ts">
import { computed } from "vue";
import MCheckbox from "../../components/morep/MCheckbox.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MLinesTable from "../../components/morep/MLinesTable.vue";
import MDateInput from "../../components/morep/MDateInput.vue";
import MSelect from "../../components/morep/MSelect.vue";
import MTextarea from "../../components/morep/MTextarea.vue";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import { blank, withLink, type Field } from "../../modules/masters/definitions";

// `cellId`: drawn in a table cell, the column header names the field, so only the control shows (no label row).
const props = defineProps<{ field: Field; disabled?: boolean; cellId?: string }>();
const model = defineModel<unknown>();
const checked = computed({
	get: () => Boolean(model.value),
	set: (value: boolean) => (model.value = value),
});
const text = computed({
	get: () =>
		model.value == null ? "" : Array.isArray(model.value) ? model.value.join("\n") : String(model.value),
	set: (value: string) => (model.value = value),
});
const link = computed({
	get: () => (model.value == null ? "" : String(model.value)),
	set: (value: string) => (model.value = value),
});
const date = computed({
	get: () => (model.value == null ? "" : String(model.value)),
	set: (value: string) => (model.value = value),
});
// A date and time: the browser's picker in local time, kept as an ISO instant.
const moment = computed({
	get: () => {
		if (!model.value) return "";
		const value = new Date(String(model.value));
		if (Number.isNaN(value.getTime())) return String(model.value).slice(0, 16);
		return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
	},
	set: (value: string) => (model.value = value ? new Date(value).toISOString() : ""),
});
const options = computed(() => (props.field.options ?? []).map((value) => ({ value, label: value })));
const tableColumns = computed<LineColumn[]>(() =>
	(props.field.columns ?? []).map((column) => ({
		key: column.key,
		label: column.label,
		kind: column.type === "decimal" || column.type === "int" ? "quantity" : "text",
		width: "w-48",
	})),
);
const rows = computed({
	get: () => (Array.isArray(model.value) ? model.value : []) as Record<string, unknown>[],
	set: (value: Record<string, unknown>[]) => (model.value = value),
});
const newLine = () => blank(props.field.columns ?? []);

function setLine(line: Record<string, unknown>, key: string, value: unknown) {
	line[key] = value;
}
</script>

<template>
	<MCheckbox v-if="field.type === 'check'" v-model="checked" :label="field.label" :disabled="disabled" />
	<MLinesTable
		v-else-if="field.type === 'table'"
		v-model="rows"
		:columns="tableColumns"
		:new-line="newLine"
		:add-label="field.addLabel ?? `Add ${field.label}`"
		:empty-text="field.emptyText"
		:number-label="field.numberLabel"
		:caption="field.label"
	>
		<template v-for="column in field.columns ?? []" :key="column.key" #[`cell-${column.key}`]="slotProps">
			<AppMasterField
				:field="withLink(column, slotProps.line)"
				:model-value="slotProps.line[column.key]"
				:disabled="disabled"
				:cell-id="slotProps.id"
				@update:model-value="(value) => setLine(slotProps.line, column.key, value)"
			/>
		</template>
	</MLinesTable>
	<div v-else-if="cellId" class="min-w-0">
		<label :for="cellId" class="sr-only">{{ field.label }}</label>
		<MLinkField
			v-if="field.type === 'link' && field.link"
			v-model="link"
			:doctype="field.link"
			:pick="field.pick"
			:id="cellId"
			:required="field.required"
			:disabled="disabled || field.readOnly"
		/>
		<MSelect
			v-else-if="field.type === 'select'"
			v-model="text"
			:id="cellId"
			:options="options"
			placeholder="Choose"
			:required="field.required"
			:disabled="disabled || field.readOnly"
		/>
		<MInput
			v-else-if="field.type === 'datetime'"
			v-model="moment"
			:id="cellId"
			kind="datetime"
			:disabled="disabled || field.readOnly"
		/>
		<MDateInput
			v-else-if="field.type === 'date'"
			v-model="date"
			:id="cellId"
			:disabled="disabled || field.readOnly"
		/>
		<MInput
			v-else
			v-model="text"
			:id="cellId"
			:kind="field.type === 'decimal' || field.type === 'int' ? 'quantity' : 'text'"
			:disabled="disabled || field.readOnly"
		/>
	</div>
	<MField v-else v-slot="f" :label="field.label" :required="field.required" :disabled="disabled">
		<MLinkField
			v-if="field.type === 'link' && field.link"
			v-model="link"
			:doctype="field.link"
			:pick="field.pick"
			:id="f.id"
			:described-by="f.describedBy"
			:disabled="disabled || field.readOnly"
		/>
		<MSelect
			v-else-if="field.type === 'select'"
			v-model="text"
			:id="f.id"
			:options="options"
			placeholder="Choose"
			:required="field.required"
			:described-by="f.describedBy"
			:disabled="disabled || field.readOnly"
		/>
		<MInput
			v-else-if="field.type === 'datetime'"
			v-model="moment"
			:id="f.id"
			kind="datetime"
			:invalid="f.invalid"
			:described-by="f.describedBy"
			:disabled="disabled || field.readOnly"
		/>
		<MDateInput
			v-else-if="field.type === 'date'"
			v-model="date"
			:id="f.id"
			:invalid="f.invalid"
			:described-by="f.describedBy"
			:disabled="disabled || field.readOnly"
		/>
		<MTextarea
			v-else-if="field.type === 'text'"
			v-model="text"
			:id="f.id"
			:described-by="f.describedBy"
			:disabled="disabled || field.readOnly"
		/>
		<MInput
			v-else
			v-model="text"
			:id="f.id"
			:kind="field.type === 'decimal' || field.type === 'int' ? 'quantity' : 'text'"
			:invalid="f.invalid"
			:described-by="f.describedBy"
			:disabled="disabled || field.readOnly"
		/>
	</MField>
</template>
