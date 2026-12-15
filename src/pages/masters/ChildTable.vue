<script setup lang="ts">
import { Button } from "frappe-ui";
import { computed } from "vue";
import { blank, withLink, type Field } from "../../modules/masters/definitions";
import MasterField from "./MasterField.vue";

// A child table: one row per line, a column per field, with Add Row and Remove, as in an ERPNext form.
// `display` gives read-only columns their value (an amount the form computes).
const props = defineProps<{
	field: Field;
	disabled?: boolean;
	display?: (index: number, key: string) => unknown;
}>();
const model = defineModel<Record<string, unknown>[]>({ default: () => [] });
const columns = computed(() => props.field.columns ?? []);

function set(index: number, key: string, value: unknown) {
	model.value = model.value.map((line, i) => (i === index ? { ...line, [key]: value } : line));
}

const add = () => (model.value = [...model.value, blank(columns.value)]);
const remove = (index: number) => (model.value = model.value.filter((_, i) => i !== index));
</script>

<template>
	<div class="flex flex-col gap-2">
		<p class="text-base font-medium text-ink-gray-8">{{ field.label }}</p>
		<div class="app-table-scroll" tabindex="0" role="region" :aria-label="field.label">
			<table class="app-table" :aria-label="field.label">
				<thead>
					<tr class="border-b border-outline-gray-1">
						<th class="table-column-narrow">No.</th>
						<th v-for="column in columns" :key="column.key">
							{{ column.label }}
						</th>
						<th class="table-column-narrow"><span class="sr-only">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(line, index) in model" :key="index">
						<td class="table-column-narrow text-muted">{{ index + 1 }}</td>
						<td v-for="column in columns" :key="column.key">
							<span
								v-if="column.readOnly && display"
								class="block text-end tabular-nums text-ink-gray-8"
								:aria-label="column.label"
								>{{ display(index, column.key) }}</span
							>
							<MasterField
								v-else
								:field="withLink(column, line)"
								:model-value="line[column.key]"
								:disabled="disabled"
								bare
								@update:model-value="(value: unknown) => set(index, column.key, value)"
							/>
						</td>
						<td class="table-column-narrow text-end">
							<Button
								v-if="!disabled"
								variant="ghost"
								theme="red"
								size="sm"
								:aria-label="`Remove row ${index + 1}`"
								@click="remove(index)"
							>
								<template #icon><span class="lucide-trash-2 size-4" aria-hidden="true" /></template>
							</Button>
						</td>
					</tr>
					<tr v-if="model.length === 0">
						<td :colspan="columns.length + 2">No Data</td>
					</tr>
				</tbody>
			</table>
		</div>
		<div v-if="!disabled">
			<Button variant="subtle" size="sm" @click="add">Add Row</Button>
		</div>
	</div>
</template>
