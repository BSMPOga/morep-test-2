<script setup lang="ts" generic="T extends Record<string, unknown>">
import { FormControl } from "frappe-ui";
import { computed, ref } from "vue";

// A list in the Frappe desk table style, with an optional search. A cell can be customised with a slot named cell-<key>.
export interface Column {
	key: string;
	label: string;
}

const props = defineProps<{
	columns: Column[];
	rows: T[];
	emptyText?: string;
	searchable?: boolean;
}>();

const query = ref("");
const visible = computed(() => {
	const needle = query.value.trim().toLowerCase();
	if (!needle) {
		return props.rows;
	}
	return props.rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
});
</script>

<template>
	<div class="flex flex-col gap-3">
		<div v-if="searchable" class="max-w-xs">
			<FormControl v-model="query" type="text" label="Search" name="search" />
		</div>
		<div class="app-table-scroll" tabindex="0" role="region" aria-label="Searchable results">
			<table class="app-table">
				<thead>
					<tr>
						<th v-for="column in columns" :key="column.key">
							{{ column.label }}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(row, index) in visible" :key="index">
						<td v-for="column in columns" :key="column.key">
							<slot :name="`cell-${column.key}`" :row="row">{{ row[column.key] }}</slot>
						</td>
					</tr>
					<tr v-if="visible.length === 0">
						<td :colspan="columns.length">
							{{ emptyText ?? "Nothing to show yet." }}
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>
