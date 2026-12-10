<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MDateInput from "../../components/morep/MDateInput.vue";
import MField from "../../components/morep/MField.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import { submitDocument } from "../../modules/documents/documents.api";
import { formatMoney, statusLine } from "../../shared/format";
import { toFailure, useAction, type Failure } from "../../layouts/states";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import LinesEditor, { type EditLine } from "./LinesEditor.vue";
import LinesTable from "./LinesTable.vue";
import {
	chipFor,
	customerCard,
	loadDoc,
	nameOf,
	saveDoc,
	type CustomerCard,
	type SellingDoc,
} from "./selling.api";

// O2C.1.1 Quote a customer. One route for a new quote (form), a saved draft (form) and a sent quote (read view with
// "Turn into sales order"). ?id=<quote number> opens an existing one.
const route = useRoute();
const router = useRouter();
const today = () => new Date().toISOString().slice(0, 10);

const doc = ref<SellingDoc | null>(null);
const loading = ref(false);
const loadFailure = ref<Failure | null>(null);
const customerId = ref("");
const customerName = ref("");
const transactionDate = ref(today());
const validTill = ref("");
const lines = ref<EditLine[]>([{ itemId: "", qty: "1", rate: "" }]);
const card = ref<CustomerCard | null>(null);

const editable = computed(() => !doc.value || doc.value.docstatus === 0);

async function load() {
	const id = route.query.id;
	if (typeof id !== "string") return;
	loading.value = true;
	try {
		doc.value = await loadDoc("Quotation", id);
		const p = doc.value.payload;
		customerId.value = p.customerId;
		transactionDate.value = p.transactionDate ?? today();
		validTill.value = p.validTill ?? "";
		lines.value = p.items.map((l) => ({ itemId: l.itemId, qty: l.qty, rate: l.rate ?? "" }));
	} catch (cause) {
		loadFailure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(load);
watch(customerId, async (id) => {
	customerName.value = await nameOf("Customer", id);
	card.value = id ? await customerCard(id).catch(() => null) : null;
});

const body = () => ({
	customerId: customerId.value,
	transactionDate: transactionDate.value,
	validTill: validTill.value || null,
	items: lines.value.map((l) => ({ itemId: l.itemId, qty: l.qty, ...(l.rate ? { rate: l.rate } : {}) })),
});

async function persist() {
	const saved = await saveDoc("Quotation", doc.value?.name ?? null, body());
	doc.value = saved;
	if (route.query.id !== saved.name) await router.replace({ query: { id: saved.name } });
	return saved;
}
const save = useAction(async () => {
	await persist();
});
const send = useAction(async () => {
	const saved = await persist();
	doc.value = (await submitDocument("Quotation", saved.name)) as unknown as SellingDoc;
	await load();
});
const failure = computed(() => loadFailure.value ?? send.failure.value ?? save.failure.value);
const state = computed(() => (loading.value ? "loading" : (failure.value?.state ?? "default")));
const fieldError = (f: string) => save.fieldError(f) ?? send.fieldError(f);
const lineError = (i: number, f: string) => {
	const list = [...(save.failure.value?.fieldErrors ?? []), ...(send.failure.value?.fieldErrors ?? [])];
	return list.find((e) => new RegExp(`items[.\\[]${i}\\]?\\.${f}$`).test(e.field))?.message;
};

const status = computed(() => chipFor(doc.value?.payload.status ?? "Draft"));
const title = computed(() => (customerName.value ? `Quote for ${customerName.value}` : "New quote"));
const chain = computed<ChainNode[]>(() => [
	{ job: "Quote", number: doc.value?.name ?? "Not created yet", state: doc.value ? "current" : "next" },
	{ job: "Sales order", number: "Not created yet", state: "next" },
	{ job: "Dispatch", number: "Not created yet", state: "next" },
	{ job: "Customer invoice", number: "Not created yet", state: "next" },
]);
const currency = computed(() => doc.value?.payload.currency ?? "");
const totals = computed(() => {
	const p = doc.value?.payload;
	if (!p) return "";
	const c = p.currency;
	return `Net ${formatMoney(p.netTotal, c)} · Tax ${formatMoney(p.totalTaxesAndCharges, c)} · Total ${formatMoney(p.grandTotal, c)}`;
});
const customerItems = computed(() => [
	{
		label: "Credit limit",
		value: card.value?.creditLimit ? formatMoney(card.value.creditLimit, currency.value) : "None set",
	},
	{ label: "Payment terms", value: card.value?.paymentTerms ?? "None set" },
]);
</script>

<template>
	<JobPage
		:title="title"
		:status-line="doc ? statusLine(status.label, undefined, doc.updatedAt) : undefined"
		:chain="chain"
		:state="state"
		:failure="failure"
		@retry="load"
	>
		<template #status><MStatusChip :tone="status.tone" :label="status.label" /></template>
		<template #actions>
			<template v-if="editable">
				<MButton :loading="save.pending.value" @click="save.run()">Save for later</MButton>
				<MButton variant="primary" :loading="send.pending.value" @click="send.run()">Send quote</MButton>
			</template>
			<MButton
				v-else-if="doc?.payload.status === 'Open' || doc?.payload.status === 'Partially Ordered'"
				variant="primary"
				:to="{ path: '/app/sales/orders/new', query: { quote: doc.name } }"
				>Turn into sales order</MButton
			>
		</template>

		<MCard :title="editable ? 'Quote' : 'Lines'">
			<template v-if="editable">
				<div class="grid grid-cols-3 gap-4">
					<MField v-slot="f" label="Customer" :error="fieldError('customerId')">
						<MLinkField
							v-model="customerId"
							doctype="Customer"
							:pick="(o) => !o.disabled"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
					<MField v-slot="f" label="Quote date" :error="fieldError('transactionDate')">
						<MDateInput
							v-model="transactionDate"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
					<MField v-slot="f" label="Valid until" :error="fieldError('validTill')">
						<MDateInput v-model="validTill" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
					</MField>
				</div>
				<LinesEditor v-model="lines" :error-for="lineError" :currency="currency" />
			</template>
			<template v-else-if="doc">
				<LinesTable :lines="doc.payload.items" :currency="doc.payload.currency" discount />
				<p class="text-right text-heading text-ink" data-testid="quote-totals">{{ totals }}</p>
			</template>
		</MCard>

		<template #side>
			<MCard v-if="customerId" title="Customer"><MKeyValue :items="customerItems" /></MCard>
		</template>
	</JobPage>
</template>
