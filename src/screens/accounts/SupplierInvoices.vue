<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { pageDocuments } from "../../modules/documents/documents.api";
import { useLoad } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";
import { isOn } from "../../shared/flags";

// P2P.4.1 Supplier invoices to process: draft Purchase Invoices waiting to be checked and booked.
// Held back (CAP-21): the e-mail inbox, upload, "Read by AI" and the match result column (flags below).
const router = useRouter();
const limit = 20;
const offset = ref(0);
interface InvoiceRow extends Record<string, unknown> {
	id: string;
	name: string;
	received: string;
	supplier: string;
	total: string;
	status: string;
}

const { data, state, failure, reload } = useLoad(
	async () => {
		const page = await pageDocuments("Purchase Invoice", {
			docstatus: 0,
			limit,
			offset: offset.value,
			order: "newest",
		});
		return {
			total: page.total,
			rows: page.rows.map((row): InvoiceRow => ({
				id: row.id,
				name: row.name,
				received: formatDate(row.createdAt),
				supplier: row.supplier ?? "",
				total: formatMoney(row.grandTotal, row.currency ?? undefined),
				status: row.status ?? "Draft",
			})),
		};
	},
	(value) => value.rows.length === 0,
);

const columns = computed<TableColumn<InvoiceRow>[]>(() => [
	{ key: "received", label: "Received", width: "w-32" },
	{ key: "supplier", label: "Supplier" },
	{ key: "name", label: "Invoice no.", kind: "code", to: (r) => matchRoute(r.name) },
	{ key: "total", label: "Total", kind: "number" },
	{ key: "status", label: "Status", kind: "status" },
	...(isOn("aiInvoiceReading") ? [{ key: "ai", label: "Read by AI", value: () => "—" }] : []),
	...(isOn("threeWayMatch") ? [{ key: "match", label: "Match", value: () => "—" }] : []),
]);
const rows = computed(() => data.value?.rows ?? []);
const matchRoute = (name: string) => `/app/finance/supplier-invoices/${encodeURIComponent(name)}/match`;
const openNext = () => {
	const last = [...rows.value].pop();
	if (last) void router.push(matchRoute(last.name));
};
const page = (next: number) => {
	offset.value = next;
	void reload();
};
onMounted(reload);
</script>

<template>
	<ListPage
		title="Supplier invoices"
		:columns="columns"
		:rows="rows"
		:total="data?.total"
		:offset="offset"
		:limit="limit"
		:state="state"
		:failure="failure"
		row-key="id"
		noun="invoices to process"
		empty-title="No invoices to process"
		empty-reason="Draft supplier invoices appear here until they are booked."
		@page="page"
		@retry="reload"
		@row-click="(row) => router.push(matchRoute(row.name))"
	>
		<template #actions>
			<template v-if="isOn('aiInvoiceReading')">
				<MButton disabled>Upload invoices</MButton>
				<MButton disabled>Forward e-mail address</MButton>
			</template>
			<MButton variant="primary" :disabled="!rows.length" @click="openNext">Open next</MButton>
		</template>
		<template #filters>
			<MStatusChip v-if="data?.total" tone="info" :label="`${data.total} to process`" />
		</template>
		<template #cell-status="{ row }">
			<MStatusChip tone="neutral" :label="String(row.status)" />
		</template>
	</ListPage>
</template>
