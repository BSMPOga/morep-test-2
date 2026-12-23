<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MBanner, MButton, MCard, MStatusChip, MTable } from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useAction, useLoad } from "../../layouts/states";
import { formatNumber, statusLine } from "../../shared/format";
import { me } from "../../shell/me";
import { can } from "../../modules/access/access";
import { getDocument, makeFrom } from "../../modules/documents/documents.api";
import { namesOf, rowsOf } from "./stock.api";

// P2P.3.3 Goods received and PHONE.1.3 Received: what was booked in, and the next delivery.
const route = useRoute();
const name = computed(() => String(route.params.id));

type Row = { id: string; item: string; qty: string; warehouse: string };
const { data, state, failure, reload } = useLoad(async () => {
	const doc = await getDocument("Purchase Receipt", name.value);
	const rows = rowsOf(doc);
	const [items, warehouses] = await Promise.all([
		namesOf(
			"Item",
			rows.map((row) => row.itemId),
		),
		namesOf(
			"Warehouse",
			rows.map((row) => row.warehouseId),
		),
	]);
	return {
		doc,
		rows: rows.map((row): Row => ({
			id: String(row.id),
			item: items.get(row.itemId) ?? row.itemId,
			qty: formatNumber(row.qty, 0),
			warehouse: warehouses.get(String(row.warehouseId)) ?? "",
		})),
	};
});
onMounted(reload);

const submitted = computed(() => data.value?.doc.docstatus === 1);
const payload = computed(() => (data.value?.doc.payload ?? {}) as Record<string, unknown>);
const billed = computed(() => Number(payload.value.perBilled ?? 0));
// As on the classic desk (TransactionActions): a submitted receipt, not a return, not fully billed, makes the
// supplier invoice through the API's mapping, so the invoice rows link back to this receipt and its order.
const canBill = computed(
	() => submitted.value && !payload.value.isReturn && billed.value < 100 && can("accounts", "create"),
);
const router = useRouter();
const invoice = useAction(async () => makeFrom("Purchase Invoice", "Purchase Receipt", name.value));
async function toInvoice() {
	const doc = await invoice.run();
	if (doc) void router.push(`/app/r/Purchase%20Invoice/${encodeURIComponent(doc.name)}`);
}
const chain = computed<ChainNode[]>(() => [
	{ job: "Goods received", number: name.value, state: submitted.value ? "done" : "current" },
	{ job: "Supplier invoice", number: null, state: billed.value >= 100 ? "done" : "next" },
]);
const columns: TableColumn<Row>[] = [
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Received", kind: "number", width: "w-32" },
	{ key: "warehouse", label: "Put away to", width: "w-56" },
];
</script>

<template>
	<JobPage
		:title="submitted ? `${name} received` : name"
		:state="state"
		:failure="failure"
		:chain="chain"
		:status-line="
			statusLine(submitted ? 'Done' : (data?.doc.status ?? 'Draft'), me?.name, data?.doc.createdAt)
		"
		@retry="reload"
	>
		<template #status>
			<MStatusChip
				v-if="data"
				:tone="submitted ? 'success' : 'neutral'"
				:label="submitted ? 'Done' : (data.doc.status ?? 'Draft')"
			/>
		</template>
		<template #actions>
			<MButton :to="`/app/stock/returns/new?receipt=${encodeURIComponent(name)}`">Return goods</MButton>
			<MButton v-if="canBill" variant="primary" :loading="invoice.pending.value" @click="toInvoice"
				>Create supplier invoice</MButton
			>
			<MButton :variant="canBill ? 'secondary' : 'primary'" to="/app/stock/arriving">Next delivery</MButton>
		</template>
		<MBanner v-if="invoice.failure.value" type="blocked" :message="invoice.failure.value.message" />
		<NextStepBar v-if="submitted" message="Received and put away. The stock is in the warehouse." />
		<MCard v-if="data" title="What arrived">
			<MTable caption="Received lines" :columns="columns" :rows="data.rows" />
		</MCard>
	</JobPage>
</template>
