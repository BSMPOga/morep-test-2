<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { toFailure, useLoad, type Failure } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { can } from "../../modules/access/access";
import { formatDate, formatNumber } from "../../shared/format";
import { draftWorkOrders, missingOf, releaseWorkOrder, type WorkOrder } from "./manufacturing.api";

// MFG.1.1 Plan what to make: the draft work orders of the week with a material check; Release sends the ready ones.
const { data, state, failure, reload } = useLoad(draftWorkOrders, (orders) => orders.length === 0);
onMounted(reload);

const ready = computed(() =>
	(data.value ?? []).filter((order) => order.shortCount === 0 && !missingOf(order).length),
);
const shortOrders = computed(() => (data.value ?? []).filter((order) => order.shortCount > 0));
const week = computed(() => {
	const monday = new Date();
	monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
	return formatDate(monday);
});
const mayRelease = computed(() => can("manufacturing", "submit"));

const releasing = ref(false);
const released = ref(0);
const blocked = ref<Failure | null>(null);
async function releaseReady() {
	releasing.value = true;
	blocked.value = null;
	released.value = 0;
	try {
		for (const order of ready.value) {
			await releaseWorkOrder(order.name);
			released.value += 1;
		}
	} catch (cause) {
		blocked.value = toFailure(cause);
	} finally {
		releasing.value = false;
		await reload();
	}
}

const shortLabel = (order: WorkOrder) => {
	const line = order.materials.find((m) => m.short > 0);
	return order.shortCount > 1
		? `${order.shortCount} items short`
		: `${formatNumber(line?.short ?? 0, 0)} short · ${line?.item ?? ""}`;
};
const columns: TableColumn<WorkOrder>[] = [
	{
		key: "name",
		label: "Work order",
		kind: "code",
		width: "w-44",
		to: (r) => `/app/production/work-orders/${r.name}/release`,
	},
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Qty", kind: "number", width: "w-24", value: (r) => formatNumber(r.qty, 0) },
	{
		key: "for",
		label: "For",
		width: "w-48",
		value: (r) => (r.hasDemand ? "Sales order demand" : "Reorder level"),
	},
	{ key: "line", label: "Line / station", width: "w-48", value: (r) => r.stations.join(", ") || "Not set" },
	{ key: "material", label: "Material", kind: "status", width: "w-56" },
];
</script>

<template>
	<JobPage
		:title="`Production schedule, week of ${week}`"
		:subtitle="
			data ? `${data.length} work order${data.length === 1 ? '' : 's'} waiting to be released` : undefined
		"
		:state="blocked ? 'blocked' : state"
		:failure="blocked ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="shortOrders.length" tone="warning" :label="`${shortOrders.length} material short`" />
		</template>
		<template #actions>
			<MButton to="/app/production/material-needs">Material needs</MButton>
			<MButton
				variant="primary"
				:disabled="!ready.length || !mayRelease"
				:loading="releasing"
				:title="mayRelease ? undefined : 'You may not release work orders'"
				@click="releaseReady"
				>Release {{ ready.length }} work order{{ ready.length === 1 ? "" : "s" }}</MButton
			>
		</template>
		<NextStepBar
			v-if="released && !blocked"
			:message="`${released} work order${released === 1 ? '' : 's'} released.`"
			:next="{ label: 'Watch the line', to: '/app/production/shop-floor' }"
		/>
		<MCard title="To make">
			<MTable
				:columns="columns"
				:rows="data ?? []"
				row-key="name"
				caption="Work orders to make"
				:loading="state === 'loading'"
			>
				<template #cell-material="{ row }">
					<MStatusChip v-if="row.shortCount === 0" tone="success" label="Ready" />
					<MStatusChip v-else tone="danger" icon="blocked" :label="shortLabel(row)" />
				</template>
				<template #empty>
					<p class="text-body text-muted">
						Nothing waiting. Draft work orders from your production plans show here.
					</p>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
