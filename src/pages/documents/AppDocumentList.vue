<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { createDocument, pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";
import { doctypeFor } from "../../modules/documents/doctypes";
import { namesOf } from "../../screens/manufacturing/manufacturing.api";
import { formatDate, formatMoney } from "../../shared/format";
import { statusTone } from "../../screens/buying/buying.api";

type ListedDocument = DocumentRow & Record<string, unknown> & { status: string };
const route = useRoute();
const router = useRouter();
const definition = computed(() => doctypeFor(String(route.meta.doctype))!);
const title = computed(() => String(route.meta.title ?? definition.value.label));
const documentLabel = computed(() => String(route.meta.documentLabel ?? definition.value.label));
const listPath = computed(() => String(route.meta.listPath ?? definition.value.path));
const detailPath = computed(() => String(route.meta.detailPath ?? listPath.value));
const limit = 20;
const offset = ref(0);

function listRow(doc: DocumentRow): ListedDocument {
	const payload = doc.payload ?? {};
	return {
		...doc,
		status: doc.status ?? String(payload.status ?? ["Draft", "Submitted", "Cancelled"][doc.docstatus] ?? ""),
		supplier: doc.supplier ?? String(payload.supplierName ?? payload.supplier ?? payload.supplierId ?? ""),
		customer: String(payload.customerName ?? payload.customer ?? payload.customerId ?? ""),
		item: String(payload.itemName ?? payload.item ?? ""),
		quantity: String(payload.quantity ?? ""),
		date: doc.date ?? String(payload.transactionDate ?? payload.postingDate ?? payload.pickupDate ?? ""),
		grandTotal: doc.grandTotal ?? String(payload.grandTotal ?? payload.totalTaxesAndCharges ?? ""),
		currency: doc.currency ?? String(payload.currency ?? ""),
		amount: String(payload.totalDebit ?? payload.totalTaxesAndCharges ?? ""),
		awbNumber: String(payload.awbNumber ?? ""),
	};
}

const page = useLoad(
	async () => {
		const result = await pageDocuments(definition.value.doctype, {
			limit,
			offset: offset.value,
			order: "newest",
		});
		const rows = result.rows.map(listRow);
		if (definition.value.doctype === "BOM") {
			const ids = [...new Set(result.rows.map((doc) => String(doc.payload?.itemId ?? "")).filter(Boolean))];
			const itemNames = await namesOf("Item", ids);
			for (const row of rows) row.item = itemNames.get(String(row.payload?.itemId ?? "")) ?? row.item;
		}
		return { rows, total: result.total };
	},
	(result) => result.rows.length === 0,
);
const create = useAction(async () => {
	if (route.meta.createPath) {
		await router.push(String(route.meta.createPath));
		return;
	}
	const doc = await createDocument(definition.value.doctype);
	await router.push(`${detailPath.value}/${encodeURIComponent(doc.name)}`);
});
onMounted(page.reload);

const failure = computed(() => create.failure.value ?? page.failure.value);
const state = computed<ScreenState>(() => {
	if (create.failure.value) return create.failure.value.state === "denied" ? "denied" : "error";
	if (page.failure.value) return page.failure.value.state === "denied" ? "denied" : "error";
	return page.state.value;
});
const rows = computed(() => page.data.value?.rows ?? []);
const columns = computed<TableColumn<ListedDocument>[]>(() => [
	{ key: "name", label: documentLabel.value, kind: "code" },
	{ key: "status", label: "Status", kind: "status" },
	...(definition.value.listColumns ?? []).map(({ key, label }) => ({
		key,
		label,
		kind: ["grandTotal", "amount", "totalTaxesAndCharges"].includes(key)
			? ("number" as const)
			: ("text" as const),
		value: (row: ListedDocument) => {
			if (["date", "postingDate"].includes(key)) return formatDate(String(row[key] ?? ""));
			if (["grandTotal", "amount", "totalTaxesAndCharges"].includes(key))
				return formatMoney(String(row[key] ?? ""), String(row.currency ?? ""));
			return String(row[key] ?? "");
		},
	})),
]);
const canCreate = computed(
	() => route.meta.createEnabled !== false && can(definition.value.module, "create"),
);

function open(row: ListedDocument) {
	void router.push(`${detailPath.value}/${encodeURIComponent(row.name)}`);
}

function goToPage(nextOffset: number) {
	offset.value = nextOffset;
	void page.reload();
}
</script>

<template>
	<ListPage
		:title="title"
		:noun="documentLabel.toLowerCase()"
		:columns="columns"
		:rows="rows"
		:total="page.data.value?.total"
		:offset="offset"
		:limit="limit"
		row-key="id"
		:state="state"
		:failure="failure"
		:empty-title="`No ${title.toLowerCase()} yet`"
		:empty-reason="definition.description"
		@page="goToPage"
		@retry="page.reload"
		@row-click="open"
	>
		<template #actions>
			<MButton v-if="canCreate" variant="primary" :loading="create.pending.value" @click="create.run()">
				Add {{ documentLabel }}
			</MButton>
		</template>
		<template #cell-status="{ row }">
			<MStatusChip :tone="statusTone(String(row.status))" :label="String(row.status)" />
		</template>
	</ListPage>
</template>
