<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { flags } from "../../shared/flags";
import { formatDate, formatNumber } from "../../shared/format";
import { can } from "../../modules/access/access";
import { optionsByIds } from "../../modules/masters/masters.api";
import { draftTimesheets, submitTimesheet } from "./projects.api";
import { logLines, type LogLine } from "./projects.logic";

// PRJ.1.2 Approve time (Figma 26:1303): the time people logged, checked for overlaps, approved in one step.
// Approving submits the timesheets. The week workflow (waiting chip, return to the person) is CAP-05, held back
// behind the timeApproval flag.
const { data, state, failure, reload } = useLoad(
	() => draftTimesheets(),
	(docs) => docs.length === 0,
);
onMounted(() => void reload());

const subtitle = computed(() =>
	data.value?.length
		? `${people.value} ${people.value === 1 ? "person" : "people"} · ${formatNumber(totalHours.value, 1)} h`
		: undefined,
);
const taskNames = ref<Record<string, string>>({});
const projectNames = ref<Record<string, string>>({});
const rows = computed(() => (data.value ? logLines(data.value) : []));
const people = computed(() => new Set(rows.value.map((r) => r.person)).size);
const totalHours = computed(() => rows.value.reduce((sum, r) => sum + Number(r.log.hours), 0));
const clean = computed(() =>
	(data.value ?? []).filter((d) => d.payload.timeLogs.every((l) => !overlaps(l.id))),
);
const cleanHours = computed(() =>
	clean.value.reduce((sum, d) => sum + d.payload.timeLogs.reduce((s, l) => s + Number(l.hours), 0), 0),
);
const overlaps = (logId: string) => rows.value.some((r) => r.log.id === logId && r.overlapHours > 0);

async function loadNames() {
	const ids = rows.value.map((r) => r.log.taskId ?? "").filter(Boolean);
	const found = await optionsByIds("Task", ids).catch(() => []);
	taskNames.value = Object.fromEntries(found.map((o) => [o.id, o.name]));
	const projects = await optionsByIds(
		"Project",
		rows.value.map((r) => r.log.projectId ?? "").filter(Boolean),
	).catch(() => []);
	projectNames.value = Object.fromEntries(projects.map((o) => [o.id, o.name]));
}
watch(data, () => void loadNames());

const columns: TableColumn<LogLine>[] = [
	{ key: "person", label: "Person", width: "w-48" },
	{
		key: "task",
		label: "Task",
		value: (r) =>
			(r.log.taskId ? taskNames.value[r.log.taskId] : undefined) ??
			(r.log.projectId ? projectNames.value[r.log.projectId] : undefined) ??
			"",
	},
	{ key: "hours", label: "Hours", kind: "number", width: "w-24", value: (r) => formatNumber(r.log.hours, 1) },
	{ key: "billable", label: "Billable", width: "w-24", value: (r) => (r.log.isBillable ? "Yes" : "No") },
	{ key: "check", label: "Check", kind: "status", width: "w-56" },
];

const approve = useAction(async () => {
	for (const doc of clean.value) await submitTimesheet(doc.row.name);
	return clean.value.length;
});
const done = ref<number | null>(null);
async function onApprove() {
	const count = await approve.run();
	if (count !== undefined) {
		done.value = count;
		await reload();
	}
}
const screenState = computed(() => (approve.failure.value ? approve.failure.value.state : state.value));
const screenFailure = computed(() => approve.failure.value ?? failure.value);
</script>

<template>
	<JobPage
		title="Approve time"
		:subtitle="subtitle"
		:state="screenState === 'empty' ? 'default' : screenState"
		:failure="screenFailure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="flags.timeApproval && data?.length" tone="waiting" label="Waiting on you" />
		</template>
		<template #actions>
			<MButton v-if="flags.timeApproval && data?.length" disabled>Return for changes</MButton>
			<MButton
				variant="primary"
				:disabled="!clean.length || !can('projects', 'submit') || approve.pending.value"
				@click="onApprove"
				>Approve {{ formatNumber(cleanHours, 1) }} h</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="done !== null"
				:message="`Approved ${done} timesheet${done === 1 ? '' : 's'}. The hours can now be billed.`"
				:next="{ label: 'Bill a project', to: '/app/projects' }"
			/>
		</template>

		<MCard title="Entries">
			<MEmptyState
				v-if="state === 'empty'"
				title="No time to approve"
				reason="Timesheets waiting for approval appear here."
			/>
			<MTable v-else :columns="columns" :rows="rows" caption="Time entries">
				<template #cell-check="{ row }">
					<MStatusChip
						v-if="row.overlapHours > 0"
						tone="warning"
						:label="`${formatNumber(row.overlapHours, 0)} h overlap ${formatDate(row.overlapDay ?? '')}`"
					/>
					<MStatusChip v-else tone="success" label="OK" />
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
