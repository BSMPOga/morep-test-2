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
import { logStatusView } from "./assets";

// MNT.1.1 Plan maintenance: every task of every maintenance plan, whatever its date (overdue first), who does it,
// and a one-click start on the next one. Each row opens "Record a maintenance visit".
const router = useRouter();
const logs = useLoad(openLogs);
onMounted(() => void logs.reload());

type Line = Record<string, unknown> & OpenLog & { dueText: string };
const rows = computed<Line[]>(() =>
	(logs.data.value ?? []).map((l): Line => ({ ...l, dueText: formatDate(l.due) })),
);
const overdue = computed(() => rows.value.filter((l) => l.status === "Overdue").length);
const next = computed(() => rows.value[0]);
const startLabel = computed(() =>
	next.value ? `Start ${next.value.assetName} ${next.value.task}`.trim() : "",
);
const visit = (key: string) => `/app/assets/maintenance/visits/new?task=${encodeURIComponent(key)}`;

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
		title="Maintenance"
		noun="maintenance tasks"
		:columns="columns"
		:rows="rows"
		:state="logs.state.value"
		:failure="logs.failure.value"
		empty-title="No maintenance planned"
		empty-reason="Add a maintenance plan for an asset; each of its tasks shows here."
		row-key="key"
		@retry="logs.reload()"
		@row-click="(r: Line) => router.push(visit(r.key))"
	>
		<template #actions>
			<MButton v-if="can('assets', 'create')" to="/app/assets/maintenance-plans/new">New plan</MButton>
			<MButton v-if="next && can('assets', 'submit')" variant="primary" :to="visit(next.key)">{{
				startLabel
			}}</MButton>
		</template>
		<template v-if="logs.state.value !== 'denied'" #filters>
			<MStatusChip v-if="overdue" tone="warning" :label="`${overdue} overdue`" />
		</template>
		<template #cell-status="{ row }">
			<MStatusChip :tone="logStatusView(row.status).tone" :label="logStatusView(row.status).label" />
		</template>
	</ListPage>
</template>
