<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { formatDate } from "../../shared/format";
import { can } from "../../modules/access/access";
import { useLoad } from "../../layouts/states";
import { openLogs, type OpenLog } from "./assets.api";
import { isoToday, logStatusView, weekOf } from "./assets";

// MNT.1.1 Plan maintenance: the open maintenance tasks that are overdue or due this week, who does them, and a
// one-click start on the next one.
const router = useRouter();
const week = weekOf(isoToday());
const logs = useLoad(openLogs);
onMounted(() => void logs.reload());

type Line = Record<string, unknown> & OpenLog & { dueText: string };
const rows = computed<Line[]>(() =>
	(logs.data.value ?? [])
		.filter((l) => l.due <= week.end)
		.map((l): Line => ({ ...l, dueText: formatDate(l.due) })),
);
const overdue = computed(() => rows.value.filter((l) => l.status === "Overdue").length);
const next = computed(() => rows.value[0]);
const startLabel = computed(() =>
	next.value ? `Start ${next.value.assetName} ${next.value.task}`.trim() : "",
);
const visit = (name: string) => `/app/assets/maintenance/visits/new?log=${encodeURIComponent(name)}`;

const columns: TableColumn<Line>[] = [
	{ key: "dueText", label: "Due", width: "w-36" },
	{ key: "assetName", label: "Asset" },
	{ key: "task", label: "Task" },
	{ key: "who", label: "Who", width: "w-36" },
	{ key: "status", label: "Status", kind: "status", width: "w-40" },
];
</script>

<template>
	<ListPage
		title="Maintenance this week"
		noun="maintenance tasks"
		:columns="columns"
		:rows="rows"
		:state="logs.state.value"
		:failure="logs.failure.value"
		empty-title="Nothing to maintain this week"
		empty-reason="Overdue tasks and tasks due before the end of the week show here."
		row-key="name"
		@retry="logs.reload()"
		@row-click="(r: Line) => router.push(visit(r.name))"
	>
		<template #actions>
			<MButton v-if="next && can('assets', 'submit')" variant="primary" :to="visit(next.name)">{{
				startLabel
			}}</MButton>
		</template>
		<template v-if="logs.state.value !== 'denied'" #filters>
			<MStatusChip v-if="overdue" tone="warning" :label="`${overdue} overdue`" />
			<p class="text-label text-muted">Week of {{ formatDate(week.start) }}</p>
		</template>
		<template #cell-status="{ row }">
			<MStatusChip :tone="logStatusView(row.status).tone" :label="logStatusView(row.status).label" />
		</template>
	</ListPage>
</template>
