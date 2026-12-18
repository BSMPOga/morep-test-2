<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTimeline from "../../components/morep/MTimeline.vue";
import AppAttachments from "../../components/ui/AppAttachments.vue";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import PrintPreview from "../../components/ui/PrintPreview.vue";
import { makeFrom } from "../../modules/documents/documents.api";
import { can } from "../../modules/access/access";
import AppTransactionForm from "../../modules/transactions/AppTransactionForm.vue";
import { createPickFromSalesOrder } from "../stock-operations/stock-operations.api";
import { formatDate, formatDateTime, formatMoney, statusLine } from "../../shared/format";
import { toFailure, useAction, type Failure } from "../../layouts/states";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { chipFor, loadDoc, type SellingDoc } from "./selling.api";

// O2C.1.3 Order confirmed: where the order is. A draft opens the order form instead.
const route = useRoute();
const router = useRouter();
const name = computed(() => String(route.params.id));
const doc = ref<SellingDoc | null>(null);
const loading = ref(true);
const loadFailure = ref<Failure | null>(null);

async function load() {
	loading.value = true;
	loadFailure.value = null;
	try {
		doc.value = await loadDoc("Sales Order", name.value);
		if (doc.value.docstatus === 0)
			await router.replace({ path: "/app/sales/orders/new", query: { id: name.value } });
	} catch (cause) {
		loadFailure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(load);

const toInvoice = useAction(async () => {
	const invoice = await makeFrom("Sales Invoice", "Sales Order", name.value);
	await router.push({ path: "/app/sales/invoices/new", query: { id: invoice.name } });
});
const toPick = useAction(async () => {
	const pick = await createPickFromSalesOrder(name.value);
	await router.push(`/app/stock/pick/${encodeURIComponent(pick.name)}/setup`);
});
const failure = computed(() => loadFailure.value ?? toInvoice.failure.value ?? toPick.failure.value);
const state = computed(() => (loading.value ? "loading" : (failure.value?.state ?? "default")));
const status = computed(() => {
	const s = doc.value?.payload.status ?? "";
	return s === "Draft" || s.startsWith("To ") ? { tone: "success" as const, label: "Done" } : chipFor(s);
});
const canPick = computed(
	() =>
		doc.value?.docstatus === 1 &&
		Number(doc.value.payload.perDelivered ?? 0) < 100 &&
		!["On Hold", "Closed", "Completed"].includes(String(doc.value.payload.status ?? "")) &&
		can("stock", "create"),
);
const chain = computed<ChainNode[]>(() => [
	{ job: "Sales order", number: name.value, state: "done" },
	{
		job: "Dispatch",
		number: doc.value?.payload.deliveryDate ? formatDate(doc.value.payload.deliveryDate) : "Not created yet",
		state: "next",
	},
]);
const steps = computed(() => {
	const p = doc.value?.payload;
	if (!p) return [];
	return [
		{ state: "done" as const, text: `Confirmed · ${formatDateTime(doc.value?.updatedAt)}` },
		{ state: "current" as const, text: `${p.status} · ${formatMoney(p.grandTotal, p.currency)}` },
		{
			state: "upcoming" as const,
			text: `Pick and dispatch · ${p.deliveryDate ? formatDate(p.deliveryDate) : "date not set"}`,
		},
	];
});
const details = computed<Record<string, unknown>>(() => ({ ...(doc.value?.payload ?? {}) }));
// Custom fields (Customize Form), read-only on a confirmed order.
const custom = useCustomFields("Sales Order");
watch(
	() => doc.value?.payload,
	(payload) => custom.load(payload as Record<string, unknown> | undefined),
	{ immediate: true },
);
</script>

<template>
	<JobPage
		:title="`${name} confirmed`"
		:status-line="doc ? statusLine(status.label, undefined, doc.updatedAt) : undefined"
		:chain="chain"
		:state="state"
		:failure="failure"
		@retry="load"
	>
		<template #status><MStatusChip :tone="status.tone" :label="status.label" /></template>
		<template #actions>
			<MButton :loading="toInvoice.pending.value" @click="toInvoice.run()">Invoice this order</MButton>
			<MButton v-if="canPick" :loading="toPick.pending.value" @click="toPick.run()">Create Pick List</MButton>
			<MButton v-else variant="primary" to="/app/sales/orders/new">Next order</MButton>
			<MButton v-if="canPick" variant="tertiary" to="/app/sales/orders/new">Next order</MButton>
		</template>
		<MCard title="Where it is"><MTimeline :steps="steps" /></MCard>
		<AppTransactionForm v-if="doc" :model-value="details" doctype="Sales Order" disabled />
		<CustomFieldsCard v-if="doc" :state="custom" disabled />
		<MCard v-if="doc" title="Print"><PrintPreview doctype="Sales Order" :name="doc.name" /></MCard>
		<MCard v-if="doc"><AppAttachments doctype="Sales Order" :doc-name="doc.name" /></MCard>
		<MCard v-if="doc"><AppAuditLog doctype="Sales Order" :doc-name="doc.name" /></MCard>
	</JobPage>
</template>
