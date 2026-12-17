<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";
import { openQuotations, statusTone, type Row } from "./buying.api";

// P2P.2.2: submitted supplier quotes, one chosen to order from. The side-by-side line comparison and the
// recommended pick are held back (CAP-32, flag quoteCompare); the list and the choice are live.
const router = useRouter();
const { data, state, failure, reload } = useLoad(openQuotations, (rows) => rows.length === 0);
onMounted(reload);
const selected = ref<unknown[]>([]);
const rows = computed(() => data.value ?? []);
const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Quote", kind: "code" },
	{ key: "supplier", label: "Supplier" },
	{ key: "date", label: "Date", value: (r) => formatDate(r.date as string) },
	{
		key: "grandTotal",
		label: "Total",
		kind: "number",
		value: (r) => formatMoney(r.grandTotal as string, r.currency as string),
	},
	{ key: "status", label: "Status", kind: "status" },
];
// A row opens the quote to read it; the checkbox chooses it for the order.
const open = (row: Row) => router.push(`/app/buying/supplier-quotes/${encodeURIComponent(String(row.name))}`);
// P2P.2.2 → P2P.2.3: the order form opens drafted from the chosen quote, to check before sending.
async function createOrder() {
	const quote = selected.value[0] as string | undefined;
	if (!quote) return;
	await router.push({ path: "/app/buying/purchase-orders/new", query: { quote } });
}
</script>

<template>
	<ListPage
		v-model:selected="selected"
		title="Compare supplier quotes"
		noun="quotes"
		:columns="columns"
		:rows="rows"
		row-key="name"
		:state="state"
		:failure="failure"
		selectable
		empty-title="No supplier quotes to compare"
		empty-reason="Submitted quotes from suppliers appear here."
		@retry="reload"
		@row-click="open"
	>
		<template #actions>
			<MButton variant="primary" :disabled="selected.length !== 1" @click="createOrder"
				>Create purchase order</MButton
			>
		</template>
		<template #cell-status="{ row }"
			><MStatusChip :tone="statusTone(row.status as string)" :label="row.status as string"
		/></template>
	</ListPage>
</template>
