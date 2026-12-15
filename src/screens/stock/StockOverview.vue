<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MField, MLinkField, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import type { Failure, ScreenState } from "../../layouts/states";
import { toFailure } from "../../layouts/states";
import { formatNumber } from "../../shared/format";
import { stockBalance, type BalanceRow } from "./stock.api";

type OverviewRow = BalanceRow & { id: string };
const itemId = ref("");
const warehouseId = ref("");
const rows = ref<OverviewRow[]>([]);
const loading = ref(false);
const failure = ref<Failure | null>(null);

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		const balances = await stockBalance(warehouseId.value || undefined, itemId.value || undefined);
		rows.value = balances.map((row) => ({
			...row,
			id: `${row.itemId}:${row.warehouseId}`,
		}));
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

const state = computed<ScreenState>(() => {
	if (failure.value) return failure.value.state;
	return loading.value ? "loading" : "default";
});
const columns: TableColumn<OverviewRow>[] = [
	{
		key: "itemName",
		label: "Item",
		value: (row) => row.itemName || row.item,
		to: (row) => `/app/stock/items/${encodeURIComponent(row.itemId)}`,
		wrap: true,
	},
	{
		key: "warehouse",
		label: "Warehouse",
		to: (row) => `/app/stock/warehouses/${encodeURIComponent(row.warehouseId)}`,
		wrap: true,
	},
	{
		key: "balanceQty",
		label: "Balance qty",
		kind: "number",
		value: (row) => formatNumber(row.balanceQty, 4),
		width: "w-36",
	},
	{
		key: "valuationRate",
		label: "Valuation rate",
		kind: "number",
		value: (row) => formatNumber(row.valuationRate, 2),
		width: "w-36",
	},
];

onMounted(load);
</script>

<template>
	<JobPage
		title="Stock overview"
		status-line="On-hand balances by item and warehouse"
		:state="state"
		:failure="failure"
		@retry="load"
	>
		<template #status>
			<MStatusChip tone="info" :label="`${rows.length} stock balances`" />
		</template>
		<template #actions>
			<MButton variant="secondary" :loading="loading" @click="load">Refresh</MButton>
			<MButton variant="primary" to="/app/stock/count">Count stock</MButton>
		</template>

		<MCard title="Filter stock">
			<div class="grid gap-4 md:grid-cols-2">
				<MField v-slot="f" label="Item">
					<MLinkField v-model="itemId" doctype="Item" :id="f.id" />
				</MField>
				<MField v-slot="f" label="Warehouse">
					<MLinkField v-model="warehouseId" doctype="Warehouse" :id="f.id" />
				</MField>
			</div>
			<div class="mt-4 flex justify-end">
				<MButton variant="secondary" :loading="loading" @click="load">Apply filters</MButton>
			</div>
		</MCard>

		<MCard title="Stock balances">
			<MTable :columns="columns" :rows="rows" row-key="id" caption="Stock balances" :loading="loading">
				<template #empty>
					<p class="text-body text-muted">No stock balances match these filters.</p>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
