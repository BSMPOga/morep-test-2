<script setup lang="ts">
import { computed, onMounted } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MStateView, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { useLoad } from "../../layouts/states";
import { formatDate, formatNumber } from "../../shared/format";
import { stockLedger, type LedgerRow } from "./stock.api";

const { data, state, failure, reload } = useLoad(
	async () => (await stockLedger()).slice().reverse(),
	(rows) => !rows.length,
);
const rows = computed(() => data.value ?? []);
const canMove = computed(() => can("stock", "create"));
onMounted(reload);

const columns: TableColumn<LedgerRow>[] = [
	{ key: "postingDate", label: "Date", width: "w-36", value: (row) => formatDate(row.postingDate) },
	{ key: "item", label: "Item" },
	{
		key: "voucherNo",
		label: "Transaction",
		kind: "code",
		value: (row) => `${row.voucherType} · ${row.voucherNo}`,
	},
	{ key: "warehouse", label: "Warehouse" },
	{ key: "batch", label: "Batch", width: "w-40", value: (row) => row.batch ?? "—" },
	{
		key: "actualQty",
		label: "Qty",
		kind: "number",
		width: "w-28",
		value: (row) => formatNumber(row.actualQty),
	},
	{
		key: "balanceQty",
		label: "Balance",
		kind: "number",
		width: "w-28",
		value: (row) => formatNumber(row.balanceQty),
	},
];
</script>

<template>
	<JobPage title="Move stock" :state="state" :failure="failure" @retry="reload">
		<template #actions>
			<MButton v-if="canMove" variant="primary" to="/app/stock/move/new">Move stock</MButton>
		</template>

		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="No inventory transactions yet"
			empty-reason="Posted stock receipts, issues and transfers will appear here."
		/>
		<MCard v-else-if="state !== 'error' || rows.length" title="Inventory transactions">
			<MTable :columns="columns" :rows="rows" row-key="id" caption="Inventory transactions"> </MTable>
		</MCard>
	</JobPage>
</template>
