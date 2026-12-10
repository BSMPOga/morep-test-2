<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTimeline from "../../components/morep/MTimeline.vue";
import { makeFrom } from "../../modules/documents/documents.api";
import { formatDate, formatDateTime, formatMoney, statusLine } from "../../shared/format";
import { toFailure, useAction, type Failure } from "../../layouts/states";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import LinesTable from "./LinesTable.vue";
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
const failure = computed(() => loadFailure.value ?? toInvoice.failure.value);
const state = computed(() => (loading.value ? "loading" : (failure.value?.state ?? "default")));
const status = computed(() => {
	const s = doc.value?.payload.status ?? "";
	return s === "Draft" || s.startsWith("To ") ? { tone: "success" as const, label: "Done" } : chipFor(s);
});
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
			<MButton variant="primary" to="/app/sales/orders/new">Next order</MButton>
		</template>
		<MCard title="Where it is"><MTimeline :steps="steps" /></MCard>
		<MCard v-if="doc" title="Lines">
			<LinesTable :lines="doc.payload.items" :currency="doc.payload.currency" />
		</MCard>
	</JobPage>
</template>
