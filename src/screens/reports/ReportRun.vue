<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import ReportPage from "../../layouts/ReportPage.vue";
import { useLoad } from "../../layouts/states";
import {
	MButton,
	MCard,
	MCheckbox,
	MDateInput,
	MEmptyState,
	MField,
	MInput,
	MLinkField,
	MMetricTile,
	MSelect,
	MTable,
} from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { formatDate, formatDateTime, groupDigits } from "../../shared/format";
import type { Field } from "../../modules/masters/definitions";
import { leaf } from "../../modules/buying/buying";
import { reportStart } from "../../modules/projects/reports";
import {
	accountsDefinition,
	catalogEntry,
	operationsDefinition,
	runAccounts,
	runOperations,
	runStock,
	stockDefinition,
	type ReportResult,
} from "./reports.api";
import SaveAsBar from "./SaveAsBar.vue";
import { csvLine } from "../../shared/data-import";
import { download } from "../../modules/reports/report-builder.api";

// REP.1.2: run one report. Filters sit above the metric tiles and the table; read-only, so the only action is Run.
// Save as and Export (CSV) are in the actions; drill-down from a figure (CAP-02) is not built.
// A module's own report route (Stock › Stock ledger) names its report in meta.report and leaves out the catalogue link.
const route = useRoute();
const fixed = computed(() => (route.meta.report ? String(route.meta.report) : null));
const entry = computed(() => catalogEntry(fixed.value ?? String(route.params.slug)));
const title = computed(() => String(route.meta.reportTitle ?? entry.value?.title ?? "Report"));
// Every stock report narrows by item and warehouse as well as its dates.
const STOCK_FILTERS: Field[] = [
	{ key: "itemId", label: "Item", type: "link", link: "Item" },
	{ key: "warehouseId", label: "Warehouse", type: "link", link: "Warehouse", pick: leaf },
];
const filters = ref<Record<string, unknown>>({});
// Columns hidden by the Columns dialog or a saved report (Save as).
const hidden = ref<string[]>([]);
const fields = ref<Field[]>([]);
const refreshed = ref("");

function reset() {
	const current = entry.value;
	if (!current) return;
	hidden.value = [];
	if (current.kind === "accounts") {
		const definition = accountsDefinition(current);
		fields.value = definition.filters;
		filters.value = definition.initial();
	} else if (current.kind === "operations") {
		const definition = operationsDefinition(current);
		fields.value = definition.filters;
		filters.value = definition.filters.some((field) => field.key === "fromDate") ? reportStart() : {};
	} else {
		const definition = stockDefinition(current);
		fields.value = [
			...definition.dates.map((d): Field => ({ key: d.key, label: d.label, type: "date" })),
			...STOCK_FILTERS,
		];
		filters.value = Object.fromEntries(definition.dates.map((d) => [d.key, d.initial()]));
	}
}

const { data, state, failure, reload } = useLoad<ReportResult | null>(
	async () => {
		const current = entry.value;
		if (!current) return null;
		const result =
			current.kind === "accounts"
				? await runAccounts(current, filters.value)
				: current.kind === "operations"
					? await runOperations(current, filters.value)
					: await runStock(current, filters.value as Record<string, string>);
		refreshed.value = formatDateTime(new Date());
		return result;
	},
	(result) => !result || result.table.rows.length === 0,
);

watch(
	entry,
	() => {
		reset();
		if (entry.value) void reload();
	},
	{ immediate: true },
);

const allColumns = computed(() => data.value?.table.columns ?? []);
const visibleColumns = computed(() => allColumns.value.filter((c) => !hidden.value.includes(c.key)));
// A saved version's filters, on top of the report's own defaults.
function applySaved(saved: Record<string, unknown>) {
	const keep = hidden.value;
	reset();
	hidden.value = keep;
	filters.value = { ...filters.value, ...saved };
	void reload();
}
const columns = computed<TableColumn<Record<string, unknown>>[]>(() =>
	visibleColumns.value.map((c, index) => ({
		key: c.key,
		label: c.label,
		kind: c.numeric ? "number" : "text",
		value: (row) => {
			const cells = (row as { cells: Record<string, unknown> }).cells;
			const value = cells[c.key] === null || cells[c.key] === undefined ? "" : String(cells[c.key]);
			if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value);
			return c.numeric ? groupDigits(value) : value;
		},
		width: index === 0 ? "w-64" : c.numeric ? "w-32" : "w-40",
	})),
);
const rows = computed(
	() =>
		(data.value?.table.rows ?? []).map((row, index) => ({ ...row, id: index })) as unknown as Record<
			string,
			unknown
		>[],
);
// A line posted by a voucher (general ledger, stock ledger) opens that voucher, where it can be cancelled or amended.
const router = useRouter();
const voucherOf = (row: Record<string, unknown>) => {
	const cells = (row as { cells?: Record<string, unknown> }).cells ?? {};
	return cells.voucherType && cells.voucherNo ? [String(cells.voucherType), String(cells.voucherNo)] : null;
};
const rowClick = computed(() =>
	rows.value.some(voucherOf)
		? {
				rowClick: (row: Record<string, unknown>) => {
					const voucher = voucherOf(row);
					if (voucher) void router.push(`/app/r/${voucher.map(encodeURIComponent).join("/")}`);
				},
			}
		: {},
);
const pageState = computed(() => {
	if (!entry.value) return "unavailable" as const;
	return state.value === "loading" || state.value === "empty" ? "default" : state.value;
});
// The table as shown (hidden columns left out) as a CSV file.
function exportCsv() {
	const cols = visibleColumns.value;
	const lines = [
		csvLine(cols.map((c) => c.label)),
		...(data.value?.table.rows ?? []).map((row) =>
			csvLine(cols.map((c) => String((row as { cells: Record<string, unknown> }).cells[c.key] ?? ""))),
		),
	];
	download(lines.join("\r\n") + "\r\n", `${title.value}.csv`);
}
const text = (key: string) => String(filters.value[key] ?? "");
const set = (key: string, value: unknown) => (filters.value = { ...filters.value, [key]: value });
const optionsOf = (field: Field) => (field.options ?? []).map((value) => ({ value, label: value }));
</script>

<template>
	<ReportPage
		:title="title"
		:definition="entry ? `${entry.module} · ${entry.definition}` : undefined"
		:state="pageState"
		:failure="failure"
		@retry="reload"
	>
		<template #actions>
			<MButton v-if="!fixed" to="/app/reports">All reports</MButton>
			<MButton v-if="entry" icon="download" :disabled="!data?.table.rows.length" @click="exportCsv"
				>Export CSV</MButton
			>
			<SaveAsBar
				v-if="entry"
				v-model:hidden="hidden"
				:slug="entry.slug"
				:columns="allColumns"
				:filters="filters"
				@apply="applySaved"
			/>
		</template>
		<template #filters>
			<MField
				v-for="field in fields"
				:key="field.key"
				v-slot="f"
				:label="field.type === 'check' ? '' : field.label"
			>
				<MDateInput
					v-if="field.type === 'date'"
					:id="f.id"
					:model-value="text(field.key)"
					:described-by="f.describedBy"
					@update:model-value="set(field.key, $event)"
				/>
				<MSelect
					v-else-if="field.type === 'select'"
					:id="f.id"
					:model-value="text(field.key)"
					:options="optionsOf(field)"
					:described-by="f.describedBy"
					@update:model-value="set(field.key, $event)"
				/>
				<MCheckbox
					v-else-if="field.type === 'check'"
					:id="f.id"
					:model-value="Boolean(filters[field.key])"
					:label="field.label"
					@update:model-value="set(field.key, $event)"
				/>
				<MLinkField
					v-else-if="field.type === 'link' && (field.link || field.linkBy)"
					:id="f.id"
					:doctype="(field.link ?? (text(field.linkBy ?? '') || 'Customer')) as never"
					:pick="field.pick"
					:model-value="text(field.key)"
					:described-by="f.describedBy"
					@update:model-value="set(field.key, $event)"
				/>
				<MInput
					v-else
					:id="f.id"
					:model-value="text(field.key)"
					:described-by="f.describedBy"
					@update:model-value="set(field.key, $event)"
				/>
			</MField>
			<MButton variant="primary" :loading="state === 'loading'" @click="reload">Run report</MButton>
		</template>
		<template #metrics>
			<MMetricTile
				v-for="metric in data?.metrics ?? []"
				:key="metric.label"
				:label="metric.label"
				:value="metric.value"
				:definition="metric.definition"
				:refresh="refreshed ? `Refreshed ${refreshed}` : undefined"
			/>
			<MMetricTile v-if="state === 'loading' && !data" label="Loading" loading />
		</template>
		<MCard title="Result"
			><MTable
				:columns="columns"
				:rows="rows"
				:loading="state === 'loading'"
				:caption="title"
				row-key="id"
				v-on="rowClick"
			>
				<template #empty>
					<MEmptyState
						title="Nothing to show for these filters"
						reason="No lines match. Widen the dates or clear a filter, then run the report again."
					/>
				</template> </MTable
		></MCard>
	</ReportPage>
</template>
