<script setup lang="ts">
import { computed, onMounted } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MStatusChip, MTable, MStateView } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { expectedDeliveries, type Delivery } from "./stock.api";

// P2P.3.1 See what is arriving today: the purchase orders still waiting for goods, oldest first.
const { data, state, failure, reload } = useLoad(expectedDeliveries, (rows) => rows.length === 0);
onMounted(reload);

const todayIso = new Date().toISOString().slice(0, 10);
const days = (due: string) => Math.round((Date.parse(todayIso) - Date.parse(due)) / 86_400_000);
const rows = computed(() => data.value ?? []);
const next = computed(() => rows.value[0]);
const toReceive = (row: Delivery) => `/app/stock/receive/${encodeURIComponent(row.name)}`;
const windowOf = (row: Delivery) => (row.due === todayIso ? "Today" : formatDate(row.due));
const columns: TableColumn<Delivery>[] = [
	{ key: "name", label: "Order", kind: "code", width: "w-48", to: (row) => toReceive(row) },
	{ key: "supplier", label: "Supplier" },
	{ key: "lines", label: "Lines", kind: "number", width: "w-24" },
	{ key: "due", label: "Due", width: "w-40", value: windowOf },
	{ key: "status", label: "Status", kind: "status", width: "w-40" },
];
</script>

<template>
	<JobPage
		:title="`Arriving today, ${formatDate(todayIso)}`"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip
				v-if="rows.length"
				tone="info"
				:label="`${rows.length} ${rows.length === 1 ? 'delivery' : 'deliveries'}`"
			/>
		</template>
		<template #actions>
			<MButton to="/app/stock/receive">Scan a packing slip</MButton>
			<MButton v-if="next" variant="primary" :to="toReceive(next)">Receive {{ next.name }}</MButton>
		</template>
		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="Nothing is expected"
			empty-reason="No purchase order is waiting for goods. Scan a packing slip to receive anything else."
		/>
		<MCard v-else title="Expected">
			<MTable caption="Expected deliveries" :columns="columns" :rows="rows" row-key="id">
				<template #cell-status="{ row }">
					<MStatusChip
						v-if="days(row.due) > 0"
						tone="danger"
						:label="`Late ${days(row.due)} ${days(row.due) === 1 ? 'day' : 'days'}`"
					/>
					<MStatusChip v-else tone="neutral" label="Expected" />
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
