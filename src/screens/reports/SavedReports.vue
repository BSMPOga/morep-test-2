<script setup lang="ts">
import { ref } from "vue";
import type { RouteLocationRaw } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MDialog, MEmptyState, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { showToast } from "../../components/morep/toast";
import { toFailure, useLoad } from "../../layouts/states";
import { deleteReport, savedReports } from "../../modules/reports/report-builder.api";
import { BUILT_IN_REPORTS, type SavedReport } from "../../shared/reports";

// Saved reports (classic /desk/reports): a Report Builder report opens in the builder; a Custom Report opens its
// built-in report.
type Row = SavedReport & Record<string, unknown>;
const { data, failure, state, reload: load } = useLoad(() => savedReports() as Promise<Row[]>);
load();

const source = (r: SavedReport) =>
	r.reportType === "Custom Report"
		? (BUILT_IN_REPORTS[r.referenceReport ?? ""]?.title ?? r.referenceReport ?? "")
		: (r.referenceDoctype ?? "");
const linkOf = (r: SavedReport): RouteLocationRaw =>
	r.reportType === "Custom Report"
		? { path: `/app/reports/${r.referenceReport}`, query: { report: r.id } }
		: { path: "/app/reports/builder", query: { report: r.id } };

const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Report", to: linkOf },
	{ key: "reportType", label: "Type", width: "w-36" },
	{ key: "source", label: "Of", value: source },
	{ key: "actions", label: "", width: "w-24" },
];

const removing = ref<SavedReport | null>(null);
const open = ref(false);
const busy = ref(false);
const error = ref<string | null>(null);
function ask(r: Row) {
	removing.value = r;
	open.value = true;
}
async function remove() {
	if (!removing.value) return;
	busy.value = true;
	error.value = null;
	try {
		await deleteReport(removing.value.id);
		showToast(`${removing.value.name} deleted.`);
		open.value = false;
		await load();
	} catch (cause) {
		error.value = toFailure(cause).message || "Could not delete the report.";
		open.value = false;
	} finally {
		busy.value = false;
	}
}
</script>

<template>
	<JobPage
		title="Saved reports"
		status-line="Reports saved for the company or your roles"
		:state="state"
		:failure="failure"
		@retry="load"
	>
		<template #actions>
			<MButton variant="primary" icon="plus" to="/app/reports/builder">New report</MButton>
		</template>
		<MBanner v-if="error" type="blocked" :message="error" />
		<MCard>
			<div class="overflow-x-auto">
				<MTable :columns="columns" :rows="data ?? []">
					<template #cell-actions="{ row }">
						<MButton v-if="row.canEdit" variant="tertiary" @click.stop="ask(row)">Delete</MButton>
					</template>
					<template #empty>
						<MEmptyState title="No saved reports yet" reason="Build one in the Report builder and save it." />
					</template>
				</MTable>
			</div>
		</MCard>
		<MDialog
			v-model:open="open"
			title="Delete report"
			:description="`Delete ${removing?.name}? This can't be undone.`"
		>
			<template #actions>
				<MButton @click="open = false">Cancel</MButton>
				<MButton variant="destructive" :loading="busy" @click="remove">Delete</MButton>
			</template>
		</MDialog>
	</JobPage>
</template>
