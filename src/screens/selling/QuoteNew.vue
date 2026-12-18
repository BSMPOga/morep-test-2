<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import AppAttachments from "../../components/ui/AppAttachments.vue";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import PrintPreview from "../../components/ui/PrintPreview.vue";
import { submitDocument } from "../../modules/documents/documents.api";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import AppTransactionForm from "../../modules/transactions/AppTransactionForm.vue";
import { SELLING_FORMS } from "../../modules/selling/selling";
import { quotationSchema } from "../../shared/selling";
import { formatMoney, statusLine } from "../../shared/format";
import { toFailure, useAction, type Failure } from "../../layouts/states";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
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
const newQuote = () => ({ ...SELLING_FORMS.Quotation.defaults() });

const doc = ref<SellingDoc | null>(null);
const loading = ref(false);
const loadFailure = ref<Failure | null>(null);
const draft = ref<Record<string, unknown>>(newQuote());
const customerId = computed(() => String(draft.value.customerId ?? ""));
const customerName = ref("");
const card = ref<CustomerCard | null>(null);
const clientErrors = ref<Record<string, string>>({});

const editable = computed(() => !doc.value || doc.value.docstatus === 0);

async function load() {
	const id =
		typeof route.params.id === "string"
			? route.params.id
			: typeof route.query.id === "string"
				? route.query.id
				: null;
	if (!id) return;
	loading.value = true;
	loadFailure.value = null;
	try {
		doc.value = await loadDoc("Quotation", id);
		draft.value = { ...newQuote(), ...doc.value.payload };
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

watch(draft, () => (clientErrors.value = {}), { deep: true });

function validatedBody() {
	const result = quotationSchema.safeParse(draft.value);
	if (!result.success) {
		clientErrors.value = Object.fromEntries(
			result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
		);
		return null;
	}
	clientErrors.value = {};
	return result.data;
}

// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Quotation");
watch(
	() => doc.value?.payload,
	(payload) => custom.load(payload),
);
async function persist(body: Record<string, unknown>) {
	const saved = await saveDoc("Quotation", doc.value?.name ?? null, { ...body, custom: custom.body() });
	doc.value = saved;
	draft.value = { ...newQuote(), ...saved.payload };
	if (route.params.id !== saved.name && route.query.id !== saved.name) {
		if (typeof route.params.id === "string")
			await router.replace(`/app/sales/quotes/${encodeURIComponent(saved.name)}`);
		else await router.replace({ query: { id: saved.name } });
	}
	return saved;
}
const save = useAction(async () => {
	const body = validatedBody();
	if (body) await persist(body);
});
const send = useAction(async () => {
	const body = validatedBody();
	if (!body) return;
	const saved = await persist(body);
	await submitDocument("Quotation", saved.name);
	await load();
});
const failure = computed(() => loadFailure.value ?? send.failure.value ?? save.failure.value);
const state = computed(() => (loading.value ? "loading" : (failure.value?.state ?? "default")));
const fieldErrors = computed(() =>
	Object.fromEntries([
		...[save, send].flatMap((action) =>
			(action.failure.value?.fieldErrors ?? []).map(({ field, message }) => [field, message]),
		),
		...Object.entries(clientErrors.value),
	]),
);

const status = computed(() => chipFor(doc.value?.payload.status ?? "Draft"));
const title = computed(() => (customerName.value ? `Quote for ${customerName.value}` : "New quote"));
const chain = computed<ChainNode[]>(() => [
	{ job: "Quote", number: doc.value?.name ?? "Not created yet", state: doc.value ? "current" : "next" },
	{ job: "Sales order", number: "Not created yet", state: "next" },
	{ job: "Dispatch", number: "Not created yet", state: "next" },
	{ job: "Customer invoice", number: "Not created yet", state: "next" },
]);
const currency = computed(() => String(draft.value.currency ?? ""));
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
			<MButton variant="tertiary" to="/app/sales/quotes">Back to quotes</MButton>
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

		<AppTransactionForm
			v-model="draft"
			doctype="Quotation"
			:disabled="!editable"
			:field-errors="fieldErrors"
		/>
		<CustomFieldsCard :state="custom" :disabled="!editable" />
		<template v-if="doc">
			<MCard title="Print"><PrintPreview doctype="Quotation" :name="doc.name" /></MCard>
			<MCard><AppAttachments doctype="Quotation" :doc-name="doc.name" /></MCard>
			<MCard><AppAuditLog doctype="Quotation" :doc-name="doc.name" /></MCard>
		</template>

		<template #side>
			<MCard v-if="customerId" title="Customer"><MKeyValue :items="customerItems" /></MCard>
		</template>
	</JobPage>
</template>
