<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { formatDateTime } from "../../shared/format";
import { loadStations, type Station } from "./manufacturing.api";

// MFG.2.1 Watch the line: each workstation, the job on it and whether it is running, idle or stopped. Refreshes
// every 30 seconds.
const { data, state, failure, reload } = useLoad(loadStations, (stations) => stations.length === 0);
const asOf = ref(new Date());
const refresh = async () => {
	await reload();
	asOf.value = new Date();
};
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
	void refresh();
	timer = setInterval(() => void refresh(), 30_000);
});
onBeforeUnmount(() => clearInterval(timer));

const running = computed(() => (data.value ?? []).filter((s) => s.status === "Production"));
// MFG.2.1 → MFG.2.2: the Primary opens the running station's work order to record what it finished; each job
// links to its job card.
const target = computed(() => running.value.find((s) => s.workOrder));
const columns: TableColumn<Station>[] = [
	{ key: "station", label: "Station", width: "w-40" },
	{
		key: "job",
		label: "Job",
		value: (r) => r.job || "—",
		to: (r) => (r.jobName ? `/app/production/job-cards/${encodeURIComponent(r.jobName)}` : undefined),
	},
	{ key: "who", label: "Who", width: "w-32", value: () => "—" },
	{ key: "progress", label: "Progress", width: "w-32", value: (r) => r.progress || "—" },
	{ key: "state", label: "State", kind: "status", width: "w-56" },
];
</script>

<template>
	<JobPage
		title="Shop floor now"
		:status-line="`Live · ${formatDateTime(asOf)}`"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip
				v-if="running.length"
				tone="info"
				:label="`${running.length} station${running.length === 1 ? '' : 's'} running`"
			/>
		</template>
		<template #actions>
			<MButton
				variant="primary"
				:disabled="!target"
				:to="
					target?.workOrder
						? `/app/production/work-orders/${encodeURIComponent(target.workOrder)}/finish`
						: undefined
				"
				>{{ target ? `Open ${target.station}` : "No job running" }}</MButton
			>
		</template>
		<MCard title="Stations">
			<MTable
				:columns="columns"
				:rows="data ?? []"
				row-key="workstationId"
				caption="Stations on the line"
				:loading="state === 'loading'"
			>
				<template #cell-state="{ row }">
					<MStatusChip v-if="row.status === 'Production'" tone="info" label="Running" />
					<MStatusChip v-else-if="row.status === 'Off'" tone="danger" icon="blocked" label="Stopped" />
					<MStatusChip v-else tone="neutral" label="Idle" />
				</template>
				<template #empty>
					<p class="text-body text-muted">No workstations are on a plant floor yet.</p>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
