<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import {
	MBanner,
	MButton,
	MCard,
	MCheckbox,
	MEmptyState,
	MField,
	MSelect,
	MStatusChip,
} from "../../components/morep";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { toFailure, type Failure } from "../../layouts/states";
import { recordLink } from "../../shell/links";
import {
	downloadTemplate,
	getImport,
	importDoctypes,
	pastImports,
	previewImport,
	runImport,
	type ImportDoctype,
} from "../../modules/data-import/data-import.api";
import {
	IMPORT_TYPES,
	type DataImportResult,
	type ImportColumn,
	type ImportLogRow,
	type ImportPreview,
	type ImportType,
} from "../../shared/data-import";

// Data Import (classic /desk/data-import): pick a document type, download its template, choose a CSV file,
// preview how its columns map, import, and read the log of each row.
const doctypes = ref<ImportDoctype[]>([]);
const doctype = ref("");
const importType = ref<ImportType>("Insert New Records");
const submitAfterImport = ref(false);
const file = ref<File | null>(null);
const picker = ref<HTMLInputElement | null>(null);
const preview = ref<ImportPreview | null>(null);
const result = ref<DataImportResult | null>(null);
const history = ref<DataImportResult[]>([]);
const loading = ref(true);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const error = ref<string | null>(null);

const chosen = computed(() => doctypes.value.find((row) => row.doctype === doctype.value));
const canSubmit = computed(() => chosen.value?.submittable && importType.value === "Insert New Records");
const doctypeOptions = computed(() =>
	doctypes.value.map((row) => ({ value: row.doctype, label: row.doctype })),
);
const typeOptions = IMPORT_TYPES.map((value) => ({ value, label: value }));
const TONES = { Success: "success", "Partial Success": "warning", Error: "danger" } as const;

async function guard(run: () => Promise<void>) {
	busy.value = true;
	error.value = null;
	try {
		await run();
	} catch (cause) {
		error.value = toFailure(cause).message ?? "Something went wrong. Try again.";
	} finally {
		busy.value = false;
	}
}

const template = () =>
	guard(async () => {
		const url = URL.createObjectURL(await downloadTemplate(doctype.value));
		Object.assign(document.createElement("a"), { href: url, download: `${doctype.value}.csv` }).click();
		URL.revokeObjectURL(url);
	});

function choose(event: Event) {
	file.value = (event.target as HTMLInputElement).files?.[0] ?? null;
	if (picker.value) picker.value.value = "";
	preview.value = null;
	result.value = null;
	if (file.value) void check();
}

const check = () =>
	guard(async () => {
		preview.value = await previewImport(doctype.value, file.value as File, importType.value);
	});

const start = () =>
	guard(async () => {
		result.value = await runImport(
			doctype.value,
			file.value as File,
			importType.value,
			Boolean(canSubmit.value && submitAfterImport.value),
		);
		history.value = await pastImports();
	});

const open = (row: DataImportResult) =>
	guard(async () => {
		result.value = await getImport(row.id);
	});

function startOver() {
	file.value = null;
	preview.value = null;
	result.value = null;
}

watch([doctype, importType], () => {
	preview.value = null;
	result.value = null;
	if (file.value && doctype.value) void check();
});

// Documents and custom DocType records open in the app; masters are named only.
const kindOf = (name: string) => doctypes.value.find((d) => d.doctype === name)?.kind;
const linkOf = (row: ImportLogRow) =>
	row.name && result.value && kindOf(result.value.doctype) !== "master"
		? recordLink(result.value.doctype, row.name, "/app")
		: undefined;

const columnCols: TableColumn<ImportColumn>[] = [
	{ key: "header", label: "Column" },
	{ key: "field", label: "Field", value: (c) => c.field ?? c.warning ?? "" },
];
const logCols: TableColumn<ImportLogRow>[] = [
	{ key: "rows", label: "Rows", width: "w-24", value: (r) => r.rows.join(", ") },
	{ key: "success", label: "Status", width: "w-28" },
	{ key: "name", label: "Record", kind: "code", value: (r) => r.name ?? "", to: linkOf },
	{ key: "message", label: "Message", wrap: true, value: (r) => r.message ?? "" },
];
const historyCols: TableColumn<DataImportResult>[] = [
	{ key: "doctype", label: "Document type" },
	{ key: "fileName", label: "File" },
	{ key: "status", label: "Status", width: "w-36" },
	{ key: "imported", label: "Imported", kind: "number", value: (r) => `${r.imported} / ${r.total}` },
	{ key: "createdAt", label: "When", value: (r) => new Date(r.createdAt).toLocaleString() },
];

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		[doctypes.value, history.value] = await Promise.all([importDoctypes(), pastImports()]);
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(load);
</script>

<template>
	<JobPage
		title="Data import"
		status-line="Create or update many records at once from a CSV file"
		:state="failure ? failure.state : loading ? 'loading' : 'default'"
		:failure="failure"
		@retry="load"
	>
		<template #actions>
			<MButton v-if="doctype" :disabled="busy" @click="template">Download template</MButton>
			<MButton v-if="result" @click="startOver">New import</MButton>
			<MButton
				v-else-if="preview"
				variant="primary"
				:loading="busy"
				:disabled="!preview.records"
				@click="start"
				>Start import</MButton
			>
		</template>
		<MBanner v-if="error" type="blocked" :message="error" />

		<MCard title="Import">
			<div class="grid gap-4 sm:grid-cols-2">
				<MField required v-slot="f" label="Document Type">
					<MSelect v-model="doctype" :id="f.id" :options="doctypeOptions" placeholder="Select option" />
				</MField>
				<MField required v-slot="f" label="Import Type">
					<MSelect v-model="importType" :id="f.id" :options="typeOptions" required />
				</MField>
			</div>
			<div v-if="doctype" class="mt-4 flex flex-wrap items-center gap-3">
				<input
					ref="picker"
					type="file"
					accept=".csv,text/csv"
					class="hidden"
					aria-label="Import file"
					@change="choose"
				/>
				<MButton :disabled="busy" @click="picker?.click()">{{
					file ? "Change file" : "Choose CSV file"
				}}</MButton>
				<span class="min-w-0 truncate text-sm text-muted">{{ file?.name ?? "No file chosen" }}</span>
			</div>
			<MCheckbox v-if="canSubmit" v-model="submitAfterImport" class="mt-4" label="Submit after import" />
		</MCard>

		<MCard v-if="preview && !result" :title="`Preview: ${preview.records} records`">
			<div class="overflow-x-auto">
				<MTable :columns="columnCols" :rows="preview.columns" row-key="header">
					<template #cell-field="{ row, value }">
						<span :class="row.warning ? 'text-warning-strong' : ''">{{ value }}</span>
					</template>
				</MTable>
			</div>
		</MCard>

		<MCard v-if="result" :title="`${result.doctype}: ${result.fileName}`">
			<div class="mb-3 flex flex-wrap items-center gap-3 text-sm">
				<MStatusChip :tone="TONES[result.status]" :label="result.status" />
				<span>{{ result.imported }} of {{ result.total }} records imported</span>
			</div>
			<div class="overflow-x-auto">
				<MTable :columns="logCols" :rows="result.log.map((r, i) => ({ ...r, id: i }))">
					<template #cell-success="{ row }">
						<MStatusChip
							:tone="row.success ? 'success' : 'danger'"
							:label="row.success ? 'Success' : 'Failed'"
						/>
					</template>
				</MTable>
			</div>
		</MCard>

		<MCard title="Past imports">
			<div v-if="history.length" class="overflow-x-auto">
				<MTable :columns="historyCols" :rows="history" @row-click="open">
					<template #cell-status="{ row }">
						<MStatusChip :tone="TONES[row.status]" :label="row.status" />
					</template>
				</MTable>
			</div>
			<MEmptyState v-else title="No imports yet" reason="Your imports and their logs appear here." />
		</MCard>
	</JobPage>
</template>
