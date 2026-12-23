<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MSelect, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { createDocument, pageDocuments } from "../../modules/documents/documents.api";
import { useAction } from "../../layouts/states";
import { can } from "../../modules/access/access";
import { useLoad } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";

// P2P.4.1 Supplier invoices: every Purchase Invoice, drafts first by default (to process). A draft opens Match to check
// and book it; a booked or cancelled one opens its page. New makes a draft and opens every field.
const STATUS = ["Draft", "Submitted", "Cancelled"] as const;
const router = useRouter();
const limit = 20;
const offset = ref(0);
const status = ref<string>("");
// Opens on "All" (the select's placeholder, value ""), as the classic list does: drafts, booked and cancelled together.
const statusOptions = STATUS.map((value) => ({ value, label: value === "Submitted" ? "Booked" : value }));
interface InvoiceRow extends Record<string, unknown> {
	id: string;
	name: string;
	received: string;
	supplier: string;
	total: string;
	status: string;
	docstatus: number;
}

const { data, state, failure, reload } = useLoad(
	async () => {
		const page = await pageDocuments("Purchase Invoice", {
			docstatus: status.value ? STATUS.indexOf(status.value as (typeof STATUS)[number]) : undefined,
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
				status: row.status ?? ["Draft", "Booked", "Cancelled"][row.docstatus] ?? "Draft",
				docstatus: row.docstatus,
			})),
		};
	},
	(value) => value.rows.length === 0,
);

const columns = computed<TableColumn<InvoiceRow>[]>(() => [
	{ key: "received", label: "Received", width: "w-32" },
	{ key: "supplier", label: "Supplier" },
	{ key: "name", label: "Invoice no.", kind: "code", to: (r) => openRoute(r) },
	{ key: "total", label: "Total", kind: "number" },
	{ key: "status", label: "Status", kind: "status" },
]);
const rows = computed(() => data.value?.rows ?? []);
const matchRoute = (name: string) => `/app/finance/supplier-invoices/${encodeURIComponent(name)}/match`;
const openRoute = (row: InvoiceRow) =>
	row.docstatus === 0
		? matchRoute(row.name)
		: `/app/finance/supplier-invoices/${encodeURIComponent(row.name)}`;
const drafts = computed(() => rows.value.filter((row) => row.docstatus === 0));
const openNext = () => {
	const last = [...drafts.value].pop();
	if (last) void router.push(matchRoute(last.name));
};
const filter = (value: string) => {
	status.value = value;
	offset.value = 0;
	void reload();
};
const create = useAction(async () => {
	const doc = await createDocument("Purchase Invoice");
	await router.push(`/app/finance/supplier-invoices/${encodeURIComponent(doc.name)}/edit`);
	return doc;
});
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
		:noun="status === 'Draft' ? 'invoices to process' : 'invoices'"
		:empty-title="status === 'Draft' ? 'No invoices to process' : 'No invoices'"
		:empty-reason="
			status === 'Draft'
				? 'Draft supplier invoices appear here until they are booked.'
				: 'Change the status to see others.'
		"
		@page="page"
		@retry="reload"
		@row-click="(row) => router.push(openRoute(row))"
	>
		<template #actions>
			<MButton
				v-if="can('accounts', 'create')"
				icon="plus"
				:loading="create.pending.value"
				@click="create.run()"
				>New invoice</MButton
			>
			<MButton variant="primary" :disabled="!drafts.length" @click="openNext">Open next</MButton>
		</template>
		<template #filters>
			<div class="w-40">
				<MSelect
					aria-label="Status"
					:model-value="status"
					:options="statusOptions"
					placeholder="All"
					@update:model-value="filter"
				/>
			</div>
			<MStatusChip
				v-if="data?.total"
				tone="info"
				:label="status === 'Draft' ? `${data.total} to process` : `${data.total} invoices`"
			/>
		</template>
		<template #cell-status="{ row }">
			<MStatusChip
				:tone="row.docstatus === 1 ? 'success' : row.docstatus === 2 ? 'danger' : 'neutral'"
				:label="String(row.status)"
			/>
		</template>
	</ListPage>
</template>
