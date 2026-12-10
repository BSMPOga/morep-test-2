<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import MButton from "../../components/morep/MButton.vue";
import { makeFrom, pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";
import { formatDate, formatMoney } from "../../shared/format";
import { toFailure, useAction, type Failure, type ScreenState } from "../../layouts/states";
import type { TableColumn } from "../../components/morep/MTable.vue";

// O2C.3.1 Invoice what was dispatched: submitted delivery notes with something left to bill. The "Ready?" column
// (credit and rate checks per dispatch, CAP-58) is held back: the API has no such check (api-gaps.md).
const router = useRouter();
type Row = DocumentRow & Record<string, unknown>;
const rows = ref<Row[]>([]);
const selected = ref<unknown[]>([]);
const loading = ref(true);
const loadFailure = ref<Failure | null>(null);

async function load() {
	loading.value = true;
	loadFailure.value = null;
	try {
		const page = await pageDocuments("Delivery Note", { docstatus: 1, limit: 500, order: "oldest" });
		rows.value = page.rows.filter((r) => r.status === "To Bill") as Row[];
	} catch (cause) {
		loadFailure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(load);

const invoice = useAction(async () => {
	const row = rows.value.find((r) => r.id === selected.value[0]);
	if (!row) return;
	const doc = await makeFrom("Sales Invoice", "Delivery Note", row.name);
	await router.push({ path: "/app/sales/invoices/new", query: { id: doc.name } });
});

const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Dispatch", kind: "code" },
	{ key: "customer", label: "Customer" },
	{ key: "date", label: "Dispatched", value: (r) => formatDate(r.date) },
	{
		key: "grandTotal",
		label: "Amount",
		kind: "number",
		value: (r) => formatMoney(r.grandTotal, r.currency ?? ""),
	},
];
const state = computed<ScreenState>(() =>
	loading.value ? "loading" : (loadFailure.value?.state ?? invoice.failure.value?.state ?? "default"),
);
const oldest = computed(() => (rows.value[0]?.date ? formatDate(rows.value[0].date) : ""));
</script>

<template>
	<ListPage
		v-model:selected="selected"
		title="Ready to invoice"
		noun="dispatches"
		:columns="columns"
		:rows="rows"
		:total="rows.length"
		:limit="500"
		:state="state"
		:failure="loadFailure ?? invoice.failure.value"
		selectable
		empty-title="Nothing waiting to be invoiced"
		empty-reason="Every dispatch has been invoiced."
		@retry="load"
	>
		<template #actions>
			<MButton
				variant="primary"
				:disabled="selected.length !== 1"
				:loading="invoice.pending.value"
				@click="invoice.run()"
				>Invoice selected</MButton
			>
		</template>
		<template #filters>
			<p v-if="rows.length" class="text-body text-muted">
				Dispatched but not invoiced · oldest {{ oldest }} · pick one dispatch to invoice
			</p>
		</template>
	</ListPage>
</template>
