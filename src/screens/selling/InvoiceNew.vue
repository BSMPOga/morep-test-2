<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MStateView from "../../components/morep/MStateView.vue";
import { submitDocument } from "../../modules/documents/documents.api";
import { formatDate, formatMoney, statusLine } from "../../shared/format";
import { toFailure, useAction, type Failure } from "../../layouts/states";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import LinesTable from "./LinesTable.vue";
import { chipFor, loadDoc, nameOf, type SellingDoc } from "./selling.api";

// O2C.3.2 Send a customer invoice: a draft invoice (made from a dispatch or an order) is checked and sent. The
// ledger posting happens when it is submitted. "Preview PDF" has no API behind it yet (api-gaps.md).
const route = useRoute();
const doc = ref<SellingDoc | null>(null);
const customerName = ref("");
const loading = ref(false);
const loadFailure = ref<Failure | null>(null);

async function load() {
	const id = route.query.id;
	if (typeof id !== "string") return;
	loading.value = true;
	loadFailure.value = null;
	try {
		doc.value = await loadDoc("Sales Invoice", id);
		customerName.value = await nameOf("Customer", doc.value.payload.customerId);
	} catch (cause) {
		loadFailure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(load);

const send = useAction(async () => {
	if (!doc.value) return;
	await submitDocument("Sales Invoice", doc.value.name);
	await load();
	sent.value = true;
});
const sent = ref(false);
const failure = computed(() => loadFailure.value ?? send.failure.value);
const state = computed(() => {
	if (loading.value) return "loading" as const;
	if (failure.value) return failure.value.state;
	if (!doc.value) return "empty" as const;
	return sent.value ? ("success" as const) : ("default" as const);
});
const draft = computed(() => doc.value?.docstatus === 0);
const status = computed(() => chipFor(doc.value?.payload.status ?? "Draft"));
const chain = computed<ChainNode[]>(() => [
	{
		job: "Customer invoice",
		number: doc.value?.name ?? "Not created yet",
		state: doc.value ? "current" : "next",
	},
	{
		job: "Payment",
		number: doc.value?.payload.dueDate ? `Due ${formatDate(doc.value.payload.dueDate)}` : "Not due yet",
		state: "next",
	},
]);
const details = computed(() => {
	const p = doc.value?.payload;
	if (!p) return [];
	return [
		{ label: "Customer", value: customerName.value },
		{
			label: "Date / due",
			value: `${formatDate(p.postingDate)}${p.dueDate ? ` / ${formatDate(p.dueDate)}` : ""}`,
		},
		{ label: "Net", value: formatMoney(p.netTotal, p.currency) },
		{ label: "Tax", value: formatMoney(p.totalTaxesAndCharges, p.currency) },
		{ label: "Total", value: formatMoney(p.grandTotal, p.currency) },
	];
});
</script>

<template>
	<JobPage
		:title="customerName ? `Invoice ${customerName}` : 'Send a customer invoice'"
		:status-line="doc ? statusLine(status.label, undefined, doc.updatedAt) : undefined"
		:chain="chain"
		:state="state === 'empty' || state === 'success' ? 'default' : state"
		:failure="failure"
		@retry="load"
	>
		<template #status><MStatusChip v-if="doc" :tone="status.tone" :label="status.label" /></template>
		<template #actions>
			<MButton v-if="draft" variant="primary" :loading="send.pending.value" @click="send.run()"
				>Send invoice</MButton
			>
			<MButton v-else variant="primary" to="/app/sales/ready-to-invoice">Back to ready to invoice</MButton>
		</template>
		<NextStepBar
			v-if="state === 'success'"
			:message="`Invoice ${doc?.name} sent to ${customerName}.`"
			:next="{ label: 'Collect payment', to: '/app/finance/collect' }"
		/>
		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="No invoice open"
			empty-reason="Pick a dispatch in Ready to invoice to make one."
		/>
		<template v-else-if="doc">
			<MCard title="Invoice"><MKeyValue :items="details" /></MCard>
			<MCard title="Lines">
				<LinesTable :lines="doc.payload.items" :currency="doc.payload.currency" />
			</MCard>
		</template>
	</JobPage>
</template>
