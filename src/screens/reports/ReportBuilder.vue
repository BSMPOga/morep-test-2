<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MBanner,
	MButton,
	MCard,
	MCheckbox,
	MDateInput,
	MEmptyState,
	MField,
	MInput,
	MMoreDetails,
	MSelect,
	MTable,
} from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { showToast } from "../../components/morep/toast";
import { toFailure, type Failure } from "../../layouts/states";
import { listRoles, type RoleRow } from "../../pages/users/users.api";
import { masterFor } from "../../modules/masters/definitions";
import { doctypeFor } from "../../modules/documents/doctypes";
import {
	cell,
	download,
	reportCsv,
	reportDoctypes,
	reportFields,
	runReport,
	savedReport,
	saveReport,
	type ReportDoctype,
} from "../../modules/reports/report-builder.api";
import {
	REPORT_AGGREGATES,
	REPORT_EXPORT_MAX,
	REPORT_OPERATORS,
	totalsRow,
	type ReportField,
	type ReportFields,
	type ReportResult,
	type ReportSettings,
	type SavedReport,
} from "../../shared/reports";

// Report Builder (classic /desk/report-builder): pick a document type's columns (and its tables'), filter, sort,
// group, total; run, page, export; save under a name for the company or some roles. `?report=<id>` opens a saved one.
const PAGE = 100;
const route = useRoute();
const router = useRouter();
const doctypes = ref<ReportDoctype[]>([]);
const roles = ref<RoleRow[]>([]);
const doctype = ref("");
const meta = ref<ReportFields>({ fields: [], tables: [] });
const blank = (): ReportSettings => ({
	columns: [],
	filters: [],
	sort: null,
	groupBy: null,
	addTotalsRow: false,
});
const settings = ref<ReportSettings>(blank());
const result = ref<ReportResult | null>(null);
const offset = ref(0);
const saved = ref<SavedReport | null>(null);
const reportName = ref("");
const roleIds = ref<string[]>([]);
const loading = ref(true);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const error = ref<string | null>(null);

const all = computed<ReportField[]>(() => [
	...meta.value.fields,
	...meta.value.tables.flatMap((t) => t.fields),
]);
const options = (fields: ReportField[]) =>
	fields.map((f) => ({
		value: f.key,
		label: f.label + (f.key.includes(".") ? ` (${f.key.split(".")[0]})` : ""),
	}));
const doctypeOptions = computed(() => doctypes.value.map((d) => ({ value: d.doctype, label: d.doctype })));
const operatorOptions = REPORT_OPERATORS.map((op) => ({ value: op, label: op }));
const aggregateOptions = REPORT_AGGREGATES.map((a) => ({ value: a, label: a }));
const orderOptions = [
	{ value: "asc", label: "Ascending" },
	{ value: "desc", label: "Descending" },
];
const groups = computed(() => [
	{ key: "", label: doctype.value, fields: meta.value.fields },
	...meta.value.tables,
]);
const typeOf = (key: string) => all.value.find((f) => f.key === key)?.type;
const isMine = computed(() => Boolean(saved.value?.canEdit && saved.value.name === reportName.value.trim()));

type Row = Record<string, unknown> & { id: number | string };
const tableColumns = computed<TableColumn<Row>[]>(() =>
	(result.value?.columns ?? []).map((column, c) => ({
		key: column.key,
		label: column.label,
		kind: column.type === "number" ? "number" : "text",
		value: (row) =>
			row.id === "total" && c === 0 && row[column.key] == null ? "Total" : cell(column, row[column.key]),
	})),
);
const tableRows = computed<Row[]>(() => {
	if (!result.value) return [];
	const rows: Row[] = result.value.rows.map((row, id) => ({ ...row, id }));
	if (settings.value.addTotalsRow && !settings.value.groupBy && rows.length)
		rows.push({ ...totalsRow(result.value.columns, result.value.rows), id: "total" });
	return rows;
});

// Sort and group-by setters keep the other half of their pair.
const sortField = computed({
	get: () => settings.value.sort?.field ?? "",
	set: (field) =>
		(settings.value.sort = field ? { field, order: settings.value.sort?.order ?? "asc" } : null),
});
const sortOrder = computed({
	get: () => settings.value.sort?.order ?? "asc",
	set: (order) => settings.value.sort && (settings.value.sort.order = order as "asc" | "desc"),
});
const groupField = computed({
	get: () => settings.value.groupBy?.field ?? "",
	set: (field) =>
		(settings.value.groupBy = field
			? { aggregate: "Count", on: null, ...settings.value.groupBy, field }
			: null),
});
const aggregate = computed({
	get: () => settings.value.groupBy?.aggregate ?? "Count",
	set: (value) =>
		settings.value.groupBy && (settings.value.groupBy.aggregate = value as "Count" | "Sum" | "Average"),
});
const groupOn = computed({
	get: () => settings.value.groupBy?.on ?? "",
	set: (on) => settings.value.groupBy && (settings.value.groupBy.on = on || null),
});

async function attempt(task: () => Promise<void>) {
	busy.value = true;
	error.value = null;
	try {
		await task();
	} catch (cause) {
		error.value = toFailure(cause).message || "Something went wrong. Try again.";
	} finally {
		busy.value = false;
	}
}

// The document type's list columns (as Frappe starts from them), else its first fields.
function defaultColumns(name: string) {
	const listed = [...(masterFor(name)?.columns ?? []), ...(doctypeFor(name)?.listColumns ?? [])].map(
		(c) => c.key,
	);
	const keys = new Set(meta.value.fields.map((f) => f.key));
	const picked = ["name", ...listed.filter((key) => key !== "name" && keys.has(key))];
	return picked.length > 1 ? picked : meta.value.fields.slice(0, 4).map((f) => f.key);
}

async function load(name: string, keep?: ReportSettings) {
	doctype.value = name;
	result.value = null;
	offset.value = 0;
	if (!name) return;
	meta.value = await reportFields(name);
	settings.value = keep ?? { ...blank(), columns: defaultColumns(name) };
	await fetchPage(0);
}
const chooseDoctype = (name: string) => attempt(() => load(name));

// Empty filter rows and half-set sort or group-by are left out.
function cleaned(): ReportSettings {
	const { sort, groupBy } = settings.value;
	return {
		...settings.value,
		filters: settings.value.filters.filter((f) => f.field),
		sort: sort?.field ? sort : null,
		groupBy: groupBy?.field ? { ...groupBy, on: groupBy.aggregate === "Count" ? null : groupBy.on } : null,
	};
}
async function fetchPage(page: number) {
	offset.value = page;
	result.value = await runReport(doctype.value, { ...cleaned(), limit: PAGE, offset: page });
}
const run = (page = 0) => attempt(() => fetchPage(page));

function toggle(key: string, on: boolean) {
	const columns = settings.value.columns.filter((c) => c !== key);
	settings.value.columns = on ? [...columns, key] : columns;
}
const addFilter = () => settings.value.filters.push({ field: "", operator: "=", value: "" });

const exportCsv = () =>
	attempt(async () => {
		const full = await runReport(doctype.value, { ...cleaned(), limit: REPORT_EXPORT_MAX, offset: 0 });
		download(reportCsv(full.columns, full.rows), `${reportName.value.trim() || doctype.value}.csv`);
	});

const save = () =>
	attempt(async () => {
		saved.value = await saveReport(
			{
				reportName: reportName.value.trim(),
				reportType: "Report Builder",
				referenceDoctype: doctype.value,
				settings: cleaned(),
				roleIds: roleIds.value,
			},
			isMine.value ? saved.value?.id : undefined,
		);
		await router.replace({ query: { report: saved.value.id } });
		showToast(`${saved.value.name} saved.`);
	});

async function openSaved(id: string) {
	const report = await savedReport(id);
	saved.value = report;
	reportName.value = report.name;
	roleIds.value = [...report.roleIds];
	await load(report.referenceDoctype ?? "", { ...blank(), ...(report.settings as ReportSettings) });
}

function setRole(id: string, on: boolean) {
	roleIds.value = on ? [...roleIds.value, id] : roleIds.value.filter((r) => r !== id);
}

watch(
	() => route.query.report,
	(id) => {
		if (id && id !== saved.value?.id) void attempt(() => openSaved(String(id)));
	},
);

async function start() {
	loading.value = true;
	failure.value = null;
	try {
		[doctypes.value, roles.value] = await Promise.all([reportDoctypes(), listRoles().catch(() => [])]);
		if (route.query.report) await openSaved(String(route.query.report));
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(start);
</script>

<template>
	<JobPage
		:title="saved ? saved.name : 'Report builder'"
		status-line="Build a report on any document type: columns, filters, sort, group and totals"
		:state="failure ? failure.state : loading ? 'loading' : 'default'"
		:failure="failure"
		@retry="start"
	>
		<template #actions>
			<MButton v-if="doctype" :disabled="busy" @click="exportCsv">Export CSV</MButton>
			<MButton v-if="doctype" variant="primary" :loading="busy" @click="run(0)">Run</MButton>
		</template>
		<MBanner v-if="error" type="blocked" :message="error" />

		<MCard title="Report">
			<MField required v-slot="f" label="Document Type" class="sm:max-w-sm">
				<MSelect
					:id="f.id"
					:model-value="doctype"
					:options="doctypeOptions"
					placeholder="Select option"
					required
					@update:model-value="chooseDoctype"
				/>
			</MField>
		</MCard>

		<MEmptyState
			v-if="!doctype"
			title="Choose a document type"
			reason="Its fields appear here to build from."
		/>

		<template v-else>
			<MCard title="Columns">
				<MMoreDetails :label="`Pick columns (${settings.columns.length})`">
					<fieldset v-for="group in groups" :key="group.key" class="mt-3">
						<legend class="mb-2 text-sm text-muted">{{ group.label }}</legend>
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
							<MCheckbox
								v-for="field in group.fields"
								:key="field.key"
								:label="field.label"
								:model-value="settings.columns.includes(field.key)"
								@update:model-value="(on: boolean) => toggle(field.key, on)"
							/>
						</div>
					</fieldset>
				</MMoreDetails>
			</MCard>

			<MCard title="Filters">
				<div
					v-for="(filter, index) in settings.filters"
					:key="index"
					class="grid items-end gap-3 border-b border-line pb-3 sm:grid-cols-[1fr_10rem_1fr_auto] sm:border-0 sm:pb-0"
				>
					<MField v-slot="f" :label="`Filter ${index + 1}`">
						<MSelect v-model="filter.field" :id="f.id" :options="options(all)" placeholder="Field" required />
					</MField>
					<MField v-slot="f" label="Operator">
						<MSelect v-model="filter.operator" :id="f.id" :options="operatorOptions" required />
					</MField>
					<MField v-if="!filter.operator.startsWith('is ')" v-slot="f" label="Value">
						<MDateInput v-if="typeOf(filter.field) === 'date'" v-model="filter.value" :id="f.id" />
						<MInput v-else v-model="filter.value" :id="f.id" />
					</MField>
					<span v-else class="hidden sm:block" />
					<MButton
						variant="tertiary"
						icon="close"
						:aria-label="`Remove filter ${index + 1}`"
						@click="settings.filters.splice(index, 1)"
					/>
				</div>
				<div><MButton icon="plus" @click="addFilter">Add filter</MButton></div>
			</MCard>

			<MCard title="Sort and group">
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					<MField v-slot="f" label="Sort By">
						<MSelect v-model="sortField" :id="f.id" :options="options(all)" placeholder="None" />
					</MField>
					<MField v-slot="f" label="Sort Order">
						<MSelect v-model="sortOrder" :id="f.id" :options="orderOptions" :disabled="!sortField" required />
					</MField>
					<MField v-slot="f" label="Group By">
						<MSelect v-model="groupField" :id="f.id" :options="options(all)" placeholder="None" />
					</MField>
					<MField v-slot="f" label="Aggregate">
						<MSelect
							v-model="aggregate"
							:id="f.id"
							:options="aggregateOptions"
							:disabled="!groupField"
							required
						/>
					</MField>
					<MField v-if="groupField && aggregate !== 'Count'" v-slot="f" label="Of">
						<MSelect
							v-model="groupOn"
							:id="f.id"
							:options="options(all.filter((x) => x.type === 'number'))"
							placeholder="Number field"
							required
						/>
					</MField>
				</div>
				<MCheckbox v-model="settings.addTotalsRow" label="Add totals row" :disabled="Boolean(groupField)" />
			</MCard>

			<MCard v-if="result" :title="`Results (${result.total})`">
				<div class="overflow-x-auto">
					<MTable :columns="tableColumns" :rows="tableRows">
						<template #empty
							><MEmptyState title="No data" reason="Change the filters and run again."
						/></template>
					</MTable>
				</div>
				<div v-if="result.total > PAGE" class="flex flex-wrap items-center gap-3 text-sm text-muted">
					<MButton :disabled="offset === 0 || busy" @click="run(offset - PAGE)">Previous</MButton>
					<span>{{ offset + 1 }}–{{ Math.min(offset + PAGE, result.total) }} of {{ result.total }}</span>
					<MButton :disabled="offset + PAGE >= result.total || busy" @click="run(offset + PAGE)"
						>Next</MButton
					>
				</div>
			</MCard>

			<MCard title="Save report">
				<MField v-slot="f" label="Report Name" class="sm:max-w-sm">
					<MInput v-model="reportName" :id="f.id" />
				</MField>
				<fieldset v-if="roles.length">
					<legend class="mb-2 text-sm text-muted">
						Only for these roles (none: everyone who can read {{ doctype }})
					</legend>
					<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
						<MCheckbox
							v-for="role in roles"
							:key="role.id"
							:label="role.name"
							:model-value="roleIds.includes(role.id)"
							@update:model-value="(on: boolean) => setRole(role.id, on)"
						/>
					</div>
				</fieldset>
				<div>
					<MButton variant="primary" :disabled="!reportName.trim() || busy" @click="save">
						{{ isMine ? "Save" : "Save as" }}
					</MButton>
				</div>
			</MCard>
		</template>
	</JobPage>
</template>
