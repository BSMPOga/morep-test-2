<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { pageDocuments } from "../../modules/documents/documents.api";
import { useLoad } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";
import { statusTone } from "./buying.api";
import type { Row } from "./buying.api";

const router = useRouter();
const limit = 20;
const offset = ref(0);
const { data, state, failure, reload } = useLoad(
	async () => {
		const page = await pageDocuments("Purchase Order", { limit, offset: offset.value, order: "newest" });
		return { rows: page.rows as Row[], total: page.total };
	},
	(value) => value.rows.length === 0,
);
onMounted(reload);
const rows = computed(() => data.value?.rows ?? []);
const columns: TableColumn<Row>[] = [
	{
		key: "name",
		label: "Purchase order",
		kind: "code",
		to: (row) => `/app/buying/purchase-orders/${encodeURIComponent(row.name)}`,
	},
	{ key: "supplier", label: "Supplier" },
	{ key: "date", label: "Date", value: (row) => formatDate(row.date as string) },
	{
		key: "grandTotal",
		label: "Total",
		kind: "number",
		value: (row) => formatMoney(row.grandTotal as string, row.currency as string),
	},
	{ key: "status", label: "Status", kind: "status" },
];
const page = (next: number) => {
	offset.value = next;
	void reload();
};
</script>

<template>
	<ListPage
		title="Purchase orders"
		noun="purchase orders"
		:columns="columns"
		:rows="rows"
		:total="data?.total"
		:offset="offset"
		:limit="limit"
		row-key="name"
		:state="state"
		:failure="failure"
		empty-title="No purchase orders yet"
		empty-reason="Create an order from an approved request or supplier quotation."
		@page="page"
		@retry="reload"
		@row-click="(row) => router.push(`/app/buying/purchase-orders/${encodeURIComponent(row.name)}`)"
	>
		<template #actions>
			<MButton variant="primary" to="/app/buying/purchase-orders/new">Create purchase order</MButton>
		</template>
		<template #cell-status="{ row }">
			<MStatusChip :tone="statusTone(row.status as string)" :label="row.status as string" />
		</template>
	</ListPage>
</template>
