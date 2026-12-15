<script setup lang="ts">
import { computed, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MMetricTile from "../../components/morep/MMetricTile.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { flags } from "../../shared/flags";
import { formatDate, formatMoney, formatNumber, formatTime } from "../../shared/format";
import { can } from "../../modules/access/access";
import { company } from "../../shell/me";
import { getProject, projectTasks, type TaskRow } from "./projects.api";
import { atRisk, projectMoney, taskChip } from "./projects.logic";

// PRJ.1.1 Run a project (Figma 26:1056): where the project stands, its tasks, and the two next steps.
// CAP-10 (cost vs budget by project dimension) is held back behind the projectMoneyCard flag.
const route = useRoute();
const id = computed(() => String(route.params.id));
const { data, state, failure, reload } = useLoad(async () => {
	const [project, tasks] = await Promise.all([getProject(id.value), projectTasks(id.value)]);
	return { project, tasks };
});
watch(id, () => void reload(), { immediate: true });

const money = computed(() => (data.value ? projectMoney(data.value.project) : null));
const risky = computed(() => (data.value ? atRisk(data.value.project, data.value.tasks) : false));
const currency = computed(() => company.value?.currency ?? "CAD");
const subtitle = computed(() => {
	const project = data.value?.project;
	if (!project) return undefined;
	const due = project.expectedEndDate ? `Due ${formatDate(project.expectedEndDate)}` : "No end date";
	return `${due} · ${formatNumber(project.percentComplete ?? "0", 0)}% complete`;
});
const refreshed = computed(() => `Updated ${formatTime(new Date())}`);

const columns: TableColumn<TaskRow>[] = [
	{ key: "subject", label: "Task" },
	{
		key: "expEndDate",
		label: "Due",
		width: "w-32",
		value: (t) => (t.expEndDate ? formatDate(t.expEndDate) : ""),
	},
	{ key: "status", label: "Status", kind: "status", width: "w-48" },
];
</script>

<template>
	<JobPage
		:title="data?.project.projectName ?? data?.project.name ?? 'Project'"
		:subtitle="subtitle"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="data && risky" tone="warning" label="At risk" />
			<MStatusChip v-else-if="data" tone="neutral" :label="data.project.status" />
		</template>
		<template #actions>
			<MButton v-if="data && can('projects', 'write')" variant="secondary" :to="`/app/projects/${id}/edit`"
				>Edit details</MButton
			>
			<MButton v-if="data && can('selling', 'create')" :to="`/app/projects/${id}/bill`"
				>Bill milestone</MButton
			>
			<MButton variant="primary" to="/app/projects/time/approve">Approve time</MButton>
		</template>

		<template v-if="data && money">
			<div v-if="flags.projectMoneyCard" class="grid gap-4 md:grid-cols-2">
				<MMetricTile
					label="Cost to date"
					:value="formatMoney(money.cost, currency)"
					:change="
						money.budgetPercent === null
							? undefined
							: `${money.budgetPercent}% of budget at ${money.donePercent}% done`
					"
					definition="Timesheet cost, purchases and stock issues tagged to this project."
					:refresh="refreshed"
					:to="`/app/projects/${id}`"
				/>
				<MMetricTile
					label="Billed"
					:value="formatMoney(money.billed, currency)"
					definition="Customer invoices for this project."
					:refresh="refreshed"
					:to="`/app/projects/${id}/bill`"
				/>
			</div>

			<MCard title="Tasks">
				<MEmptyState
					v-if="data.tasks.length === 0"
					title="No tasks yet"
					reason="Tasks added to this project appear here."
				/>
				<MTable v-else :columns="columns" :rows="data.tasks" caption="Tasks of the project">
					<template #cell-status="{ row }">
						<MStatusChip :tone="taskChip(row).tone" :label="taskChip(row).label" />
					</template>
				</MTable>
			</MCard>
		</template>
	</JobPage>
</template>
