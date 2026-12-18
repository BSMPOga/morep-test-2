<script setup lang="ts">
import { withLink, type Field } from "../../modules/masters/definitions";
import AppMasterField from "../../pages/masters/AppMasterField.vue";

// Custom fields in two columns (one on phones), bound to an object of values by fieldname: a body's `custom`, or a
// custom DocType's whole body. Table fields take the full width.
defineProps<{ fields: Field[]; disabled?: boolean }>();
const model = defineModel<Record<string, unknown>>({ default: () => ({}) });
const set = (key: string, value: unknown) => (model.value = { ...model.value, [key]: value });
</script>

<template>
	<div class="grid gap-4 md:grid-cols-2">
		<AppMasterField
			v-for="field in fields"
			:key="field.key"
			:model-value="model[field.key]"
			:field="withLink(field, model)"
			:disabled="disabled || field.readOnly"
			:class="field.type === 'table' ? 'md:col-span-2' : ''"
			@update:model-value="(value: unknown) => set(field.key, value)"
		/>
	</div>
</template>
