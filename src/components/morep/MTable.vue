<script setup lang="ts" generic="Row extends Record<string, unknown>">
import { computed, getCurrentInstance } from "vue";
import { RouterLink, type RouteLocationRaw } from "vue-router";
import MCheckbox from "./MCheckbox.vue";
import MSkeleton from "./MSkeleton.vue";
import { groupDigits } from "../../shared/format";

// Figma "Table cell" + PT-14 Lists: 36 px one-line rows at 14 px, truncation with … and the full value in the
// tooltip, numbers right-aligned with tabular figures, codes in the code style as links, header on surface-100.
// Cells can be replaced with the `cell-<key>` slot (e.g. a status chip). Bulk selection with v-model:selected.
export interface TableColumn<R> {
	key: string;
	label: string;
	kind?: "text" | "code" | "number" | "status";
	width?: string; // a Tailwind width class, e.g. "w-32"
	value?: (row: R) => string;
	to?: (row: R) => RouteLocationRaw | undefined;
	// Let the cell wrap onto several lines instead of truncating (e.g. a list of links in one cell).
	wrap?: boolean;
}
const props = withDefaults(
	defineProps<{
		columns: TableColumn<Row>[];
		rows: Row[];
		rowKey?: keyof Row & string;
		loading?: boolean;
		skeletonRows?: number;
		selectable?: boolean;
		highlight?: unknown;
		caption?: string;
		rowLabel?: (row: Row) => string;
	}>(),
	{ rowKey: "id" as never, skeletonRows: 5 },
);
const emit = defineEmits<{ rowClick: [row: Row] }>();
// A declared event never shows in $attrs, so read the listener from the props the parent passed: rows take the
// pointer only when a click opens something.
const clickable = computed(() => Boolean(getCurrentInstance()?.vnode.props?.onRowClick));
const selected = defineModel<unknown[]>("selected", { default: () => [] });

const keyOf = (row: Row): unknown => row[(props.rowKey ?? "id") as keyof Row];
const text = (row: Row, col: TableColumn<Row>) => {
	const value = col.value ? col.value(row) : String(row[col.key] ?? "");
	return col.kind === "number" ? groupDigits(value) : value;
};
const allSelected = computed(
	() => props.rows.length > 0 && props.rows.every((r) => selected.value.includes(keyOf(r))),
);
const someSelected = computed(
	() => !allSelected.value && props.rows.some((r) => selected.value.includes(keyOf(r))),
);
function toggleAll(value: boolean) {
	selected.value = value ? props.rows.map(keyOf) : [];
}
function toggle(row: Row, value: boolean) {
	const key = keyOf(row);
	selected.value = value ? [...selected.value, key] : selected.value.filter((k) => k !== key);
}
const align = (col: TableColumn<Row>) => (col.kind === "number" ? "text-right" : "text-left");
const minWidth = (col: TableColumn<Row>) =>
	col.width
		? undefined
		: col.kind === "number"
			? "7rem"
			: col.kind === "code"
				? "10rem"
				: col.kind === "status"
					? "9rem"
					: "8rem";
</script>

<template>
	<!-- The scroll box is focusable so a keyboard can scroll a table wider than a phone (WCAG 2.1.1). -->
	<div
		class="table-scroll-region min-w-0 overflow-x-auto rounded-md border border-line bg-surface-0"
		tabindex="0"
		role="region"
		:aria-label="caption ?? 'Table'"
	>
		<table class="w-max min-w-full table-auto border-collapse" :aria-busy="loading || undefined">
			<caption v-if="caption" class="sr-only">
				{{
					caption
				}}
			</caption>
			<thead>
				<tr class="h-list-row bg-surface-100">
					<th v-if="selectable" scope="col" class="w-10 px-2 text-center">
						<div class="flex justify-center">
							<MCheckbox
								:model-value="allSelected"
								:indeterminate="someSelected"
								aria-label="Select all rows"
								@update:model-value="toggleAll"
							/>
						</div>
					</th>
					<th
						v-for="col in columns"
						:key="col.key"
						scope="col"
						class="truncate px-2 text-label font-medium text-muted"
						:class="[align(col), col.width]"
						:style="{ minWidth: minWidth(col) }"
					>
						{{ col.label }}
					</th>
				</tr>
			</thead>
			<tbody>
				<template v-if="loading">
					<tr
						v-for="n in skeletonRows"
						:key="`s${n}`"
						class="h-list-row border-t border-line"
						aria-hidden="true"
					>
						<td v-if="selectable" class="w-10 px-2" />
						<td v-for="col in columns" :key="col.key" class="px-2"><MSkeleton class="h-3 w-3/4" /></td>
					</tr>
				</template>
				<tr
					v-for="row in loading ? [] : rows"
					v-else
					:key="String(keyOf(row))"
					class="h-list-row border-t border-line text-body-list text-ink"
					:class="[
						(highlight !== undefined && keyOf(row) === highlight) ||
						(selectable && selected.includes(keyOf(row)))
							? 'bg-brand-tint'
							: 'hover:bg-surface-100',
						clickable ? 'cursor-pointer' : '',
					]"
					:aria-selected="selectable ? selected.includes(keyOf(row)) : undefined"
					@click="emit('rowClick', row)"
				>
					<td v-if="selectable" class="w-10 px-2 text-center" @click.stop>
						<div class="flex justify-center">
							<MCheckbox
								:model-value="selected.includes(keyOf(row))"
								:aria-label="rowLabel ? `Select ${rowLabel(row)}` : 'Select row'"
								@update:model-value="(v: boolean) => toggle(row, v)"
							/>
						</div>
					</td>
					<td
						v-for="col in columns"
						:key="col.key"
						class="px-2"
						:class="[
							align(col),
							col.kind === 'number' ? 'tabular' : '',
							col.wrap ? 'whitespace-normal py-2' : 'truncate',
							col.width,
						]"
						:style="{ minWidth: minWidth(col) }"
						:title="col.kind === 'status' || col.wrap ? undefined : text(row, col)"
					>
						<slot :name="`cell-${col.key}`" :row="row" :value="text(row, col)">
							<RouterLink
								v-if="col.to && col.to(row)"
								:to="col.to(row)!"
								class="tabular text-code text-brand hover:underline"
								@click.stop
								>{{ text(row, col) }}</RouterLink
							>
							<span v-else :class="col.kind === 'code' ? 'tabular text-code text-brand' : ''">{{
								text(row, col)
							}}</span>
						</slot>
					</td>
				</tr>
			</tbody>
		</table>
		<div v-if="!loading && rows.length === 0 && $slots.empty" class="border-t border-line p-4">
			<slot name="empty" />
		</div>
	</div>
</template>
