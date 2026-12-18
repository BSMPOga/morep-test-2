<script setup lang="ts" generic="Line extends Record<string, unknown>">
import { computed, useId } from "vue";
import MButton from "./MButton.vue";
import MIcon from "./MIcon.vue";
import MInput from "./MInput.vue";

// The editable lines of a document (order, request, receipt, count, return): the Table cell look (36 px rows,
// header on surface-100, numbers right-aligned) with a control in each cell, a field error under the cell, a remove
// button per row and "Add a line" below. A column's cell is a text, amount or quantity input by default; replace it
// with the `cell-<key>` slot (e.g. MLinkField for the item), which gets { line, index, id, label, invalid, describedBy }.
// Field errors come from the API's 422 fieldErrors keyed "<path>.<index>.<key>" (e.g. "items.0.qty").
// `fixed`: the lines come from another document (an order, a receipt, a stock balance), so they can be edited but
// not added or removed. `numbered: false` drops the "#" column.
export interface LineColumn {
	key: string;
	label: string;
	kind?: "text" | "amount" | "quantity" | "readonly";
	width?: string; // a Tailwind width class, e.g. "w-32"
	value?: (line: never) => string; // shown for kind "readonly"
	required?: boolean; // marked * in the header
}
const props = withDefaults(
	defineProps<{
		columns: LineColumn[];
		newLine?: () => Line;
		errors?: Record<string, string>;
		path?: string;
		addLabel?: string;
		minLines?: number;
		readonly?: boolean;
		caption?: string;
		currency?: string;
		fixed?: boolean;
		numbered?: boolean;
		emptyText?: string;
		numberLabel?: string;
	}>(),
	{ path: "items", addLabel: "Add a line", minLines: 1, numbered: true, numberLabel: "#" },
);
const lines = defineModel<Line[]>({ required: true });
const uid = useId();
const columnSpan = computed(
	() => props.columns.length + (props.numbered ? 1 : 0) + (!props.readonly && !props.fixed ? 1 : 0),
);

const cellId = (index: number, key: string) => `l-${uid}-${index}-${key}`;
const errorOf = (index: number, key: string) => props.errors?.[`${props.path}.${index}.${key}`];
const numeric = (col: LineColumn) => col.kind === "amount" || col.kind === "quantity";
const minWidth = (col: LineColumn) => {
	if (col.width) return undefined;
	if (col.key.toLowerCase().startsWith("item")) return "14rem";
	if (col.key.toLowerCase().includes("date")) return "10rem";
	return numeric(col) ? "8rem" : "9rem";
};
function setCell(index: number, key: string, value: string) {
	lines.value = lines.value.map((l, i) => (i === index ? ({ ...l, [key]: value } as Line) : l));
}
function readonlyText(line: Line, col: LineColumn) {
	return col.value ? (col.value as (l: Line) => string)(line) : String(line[col.key] ?? "");
}
function add() {
	if (props.newLine) lines.value = [...lines.value, props.newLine()];
}
function remove(index: number) {
	lines.value = lines.value.filter((_, i) => i !== index);
}
</script>

<template>
	<div class="flex flex-col gap-2" data-lines-table>
		<!-- The scroll box is focusable so a keyboard can scroll a table wider than a phone (WCAG 2.1.1). -->
		<div
			class="table-scroll-region min-w-0 overflow-x-auto rounded-md border border-line bg-surface-0"
			tabindex="0"
			role="region"
			:aria-label="caption ?? 'Lines'"
		>
			<table class="w-max min-w-full table-auto border-collapse">
				<caption v-if="caption" class="sr-only">
					{{
						caption
					}}
				</caption>
				<thead>
					<tr class="bg-surface-100 text-label text-muted">
						<th v-if="numbered" class="w-10 px-3 py-2 text-left align-middle font-medium">
							{{ numberLabel }}
						</th>
						<th
							v-for="col in columns"
							:key="col.key"
							scope="col"
							class="px-3 py-2 align-middle font-medium leading-5"
							:class="[col.width, numeric(col) ? 'text-right' : 'text-left']"
							:style="{ minWidth: minWidth(col) }"
						>
							{{ col.label
							}}<span v-if="col.required && !readonly" class="text-danger" aria-hidden="true"> *</span>
						</th>
						<th v-if="!readonly && !fixed" class="w-12 px-2 py-2">
							<span class="sr-only">Remove</span>
						</th>
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="(line, index) in lines"
						:key="index"
						class="border-t border-line align-top text-body-list text-ink"
						:data-line="index"
					>
						<td v-if="numbered" class="tabular px-3 py-2 align-top text-muted">{{ index + 1 }}</td>
						<td
							v-for="col in columns"
							:key="col.key"
							class="px-3 py-2 align-top"
							:class="col.width"
							:style="{ minWidth: minWidth(col) }"
						>
							<slot
								:name="`cell-${col.key}`"
								:line="line"
								:index="index"
								:id="cellId(index, col.key)"
								:label="`${col.label}, line ${index + 1}`"
								:invalid="!!errorOf(index, col.key)"
								:described-by="errorOf(index, col.key) ? `${cellId(index, col.key)}-msg` : undefined"
							>
								<span
									v-if="col.kind === 'readonly' || readonly"
									class="block py-1"
									:class="numeric(col) || col.kind === 'readonly' ? 'tabular text-right' : ''"
									>{{ readonlyText(line, col) }}</span
								>
								<label
									v-if="col.kind !== 'readonly' && !readonly"
									:for="cellId(index, col.key)"
									class="sr-only"
									>{{ `${col.label}, line ${index + 1}` }}</label
								>
								<MInput
									v-if="col.kind !== 'readonly' && !readonly"
									:id="cellId(index, col.key)"
									:kind="col.kind ?? 'text'"
									:currency="col.kind === 'amount' ? currency : undefined"
									:model-value="String(line[col.key] ?? '')"
									:invalid="!!errorOf(index, col.key)"
									:described-by="errorOf(index, col.key) ? `${cellId(index, col.key)}-msg` : undefined"
									@update:model-value="(v: string) => setCell(index, col.key, v)"
								/>
							</slot>
							<p
								v-if="errorOf(index, col.key)"
								:id="`${cellId(index, col.key)}-msg`"
								class="mt-1 flex items-center gap-1 text-caption text-danger"
								data-field-error
							>
								<MIcon name="blocked" :size="16" />{{ errorOf(index, col.key) }}
							</p>
						</td>
						<td v-if="!readonly && !fixed" class="px-2 py-1">
							<button
								type="button"
								class="flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-surface-100 hover:text-danger disabled:opacity-40"
								:aria-label="`Remove line ${index + 1}`"
								:disabled="lines.length <= minLines"
								@click="remove(index)"
							>
								<MIcon name="close" />
							</button>
						</td>
					</tr>
					<tr v-if="lines.length === 0 && emptyText">
						<td :colspan="columnSpan" class="px-2 py-4 text-center text-muted">{{ emptyText }}</td>
					</tr>
				</tbody>
				<tfoot v-if="$slots.footer">
					<tr class="border-t border-line bg-surface-100 text-body-list">
						<slot name="footer" />
					</tr>
				</tfoot>
			</table>
		</div>
		<div v-if="!readonly && !fixed && newLine">
			<MButton variant="tertiary" icon="plus" @click="add">{{ addLabel }}</MButton>
		</div>
	</div>
</template>
