<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTimeline from "../../components/morep/MTimeline.vue";
import AppAttachments from "../../components/ui/AppAttachments.vue";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import PrintPreview from "../../components/ui/PrintPreview.vue";
import {
	getWorkflow,
	requestWorkflowApproval,
	submitDocument,
	type DocumentRow,
	type WorkflowInfo,
} from "../../modules/documents/documents.api";
import WorkflowButtons from "../../components/ui/WorkflowButtons.vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import AppTransactionForm from "../../modules/transactions/AppTransactionForm.vue";
import { SELLING_FORMS } from "../../modules/selling/selling";
import { salesOrderSchema } from "../../shared/selling";
import { formatDate, formatMoney, statusLine } from "../../shared/format";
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

// O2C.1.2 Take a sales order (all its states: new, partly filled, validation error, blocked by a rule, waiting on
// an approver, success). ?id=<order number> opens a draft; ?quote=<quote number> starts one from a sent quote.
const route = useRoute();
const router = useRouter();
const inAWeek = () => new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
const newOrder = () => ({ ...SELLING_FORMS["Sales Order"].defaults(), deliveryDate: inAWeek() });

const doc = ref<SellingDoc | null>(null);
const loading = ref(false);
const loadFailure = ref<Failure | null>(null);
const draft = ref<Record<string, unknown>>(newOrder());
const customerId = computed(() => String(draft.value.customerId ?? ""));
const customerName = ref("");
const deliveryDate = computed(() => String(draft.value.deliveryDate ?? ""));
const card = ref<CustomerCard | null>(null);
const clientErrors = ref<Record<string, string>>({});

async function load() {
	loading.value = true;
	loadFailure.value = null;
	try {
		const id = typeof route.query.id === "string" ? route.query.id : null;
		const quote = typeof route.query.quote === "string" ? route.query.quote : null;
		if (!id && quote) {
			// Start from a sent quote: its customer and lines, each line remembering its quote row.
			const q = (await loadDoc("Quotation", quote)).payload;
			draft.value = {
				...newOrder(),
				customerId: q.customerId,
				items: q.items.map((line) => ({
					...line,
					itemId: line.itemId,
					qty: line.qty,
					quotationItemId: line.id,
				})),
			};
			return;
		}
		if (!id) return;
		doc.value = await loadDoc("Sales Order", id);
		if (doc.value.docstatus === 1) {
			await router.replace({ path: `/app/sales/orders/${encodeURIComponent(id)}` });
			return;
		}
		draft.value = { ...newOrder(), ...doc.value.payload };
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
	const result = salesOrderSchema.safeParse(draft.value);
	if (!result.success) {
		clientErrors.value = Object.fromEntries(
			result.error.issues.map((issue) => [issue.path.join("."), issue.message]),
		);
		return null;
	}
	clientErrors.value = {};
	return result.data;
}

async function persist(body: Record<string, unknown>) {
	const saved = await saveDoc("Sales Order", doc.value?.name ?? null, { ...body, custom: custom.body() });
	doc.value = saved;
	draft.value = { ...newOrder(), ...saved.payload };
	if (route.query.id !== saved.name) await router.replace({ query: { id: saved.name } });
	return saved;
}
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Sales Order");
watch(
	() => doc.value?.payload,
	(payload) => custom.load(payload),
);
const save = useAction(async () => {
	const body = validatedBody();
	if (body) await persist(body);
});
const confirm = useAction(async () => {
	const body = validatedBody();
	if (!body) return;
	const saved = await persist(body);
	await submitDocument("Sales Order", saved.name);
	await router.push(`/app/sales/orders/${encodeURIComponent(saved.name)}`);
});
const askApproval = useAction(async () => {
	const body = validatedBody();
	if (!body) return;
	const saved = await persist(body);
	await requestWorkflowApproval("Sales Order", saved.name);
	doc.value = await loadDoc("Sales Order", saved.name);
	draft.value = { ...newOrder(), ...doc.value.payload };
	workflow.value = await getWorkflow("Sales Order", saved.name).catch(() => null);
});
// Approval runs on the workflow engine: past its first state the order waits, and its actions are the buttons.
const workflow = ref<WorkflowInfo | null>(null);
const flowState = computed(() => workflow.value?.state?.name);
watch(
	() => doc.value?.name,
	async (name) => {
		workflow.value = name ? await getWorkflow("Sales Order", name).catch(() => null) : null;
	},
);
async function stepped(_action: string, after: DocumentRow) {
	if (after.docstatus === 1) return router.push(`/app/sales/orders/${encodeURIComponent(after.name)}`);
	doc.value = await loadDoc("Sales Order", after.name);
	draft.value = { ...newOrder(), ...doc.value.payload };
}

const pending = computed(
	() =>
		doc.value?.payload.approvalState === "Pending Approval" ||
		(Boolean(flowState.value) && flowState.value !== "Draft"),
);
const actions = [save, confirm, askApproval];
const fieldErrors = computed(() =>
	Object.fromEntries([
		...actions.flatMap((action) =>
			(action.failure.value?.fieldErrors ?? []).map(({ field, message }) => [field, message]),
		),
		...Object.entries(clientErrors.value),
	]),
);
const failure = computed(
	() => loadFailure.value ?? actions.map((a) => a.failure.value).find((f) => f !== null) ?? null,
);
const state = computed(() => {
	if (loading.value) return "loading" as const;
	if (failure.value) return failure.value.state;
	if (pending.value) return "waiting" as const;
	return "default" as const;
});

const status = computed(() => chipFor(pending.value ? (flowState.value ?? "Pending Approval") : "Draft"));
const title = computed(() =>
	customerName.value ? `Sales order for ${customerName.value}` : "New sales order",
);
const chain = computed<ChainNode[]>(() => [
	{ job: "Sales order", number: doc.value?.name ?? "Not created yet", state: doc.value ? "current" : "next" },
	{ job: "Dispatch", number: "Not created yet", state: "next" },
	{ job: "Customer invoice", number: "Not created yet", state: "next" },
]);
const currency = computed(() => String(draft.value.currency ?? ""));
const creditItems = computed(() => [
	{
		label: "Credit limit",
		value: card.value?.creditLimit ? formatMoney(card.value.creditLimit, currency.value) : "None set",
	},
	{ label: "Payment terms", value: card.value?.paymentTerms ?? "None set" },
	...(doc.value
		? [{ label: "This order", value: formatMoney(doc.value.payload.grandTotal, doc.value.payload.currency) }]
		: []),
]);
const route_steps = computed(() => [
	{
		state: pending.value ? ("waiting" as const) : ("current" as const),
		text: pending.value ? "Waiting for a sales manager to approve" : "Not sent yet",
	},
	{ state: "upcoming" as const, text: `Deliver by ${formatDate(deliveryDate.value)}` },
]);
</script>

<template>
	<JobPage
		:title="title"
		:status-line="doc ? statusLine(status.label, undefined, doc.updatedAt) : undefined"
		:chain="chain"
		:state="state"
		:failure="failure"
		waiting-on="a sales manager to approve this order"
		@retry="load"
	>
		<template #status><MStatusChip :tone="status.tone" :label="status.label" /></template>
		<template #actions>
			<MButton :loading="save.pending.value" @click="save.run()">Save for later</MButton>
			<WorkflowButtons
				v-if="doc && pending"
				doctype="Sales Order"
				:name="doc.name"
				@loaded="workflow = $event"
				@done="stepped"
			/>
			<MButton
				v-else-if="workflow?.submitByWorkflow"
				variant="primary"
				:loading="askApproval.pending.value"
				@click="askApproval.run()"
				>Ask for approval</MButton
			>
			<MButton v-else variant="primary" :loading="confirm.pending.value" @click="confirm.run()"
				>Confirm order</MButton
			>
		</template>
		<template #blocked-actions>
			<MButton :loading="askApproval.pending.value" @click="askApproval.run()">Ask for approval</MButton>
		</template>

		<AppTransactionForm
			v-model="draft"
			doctype="Sales Order"
			:disabled="pending"
			:field-errors="fieldErrors"
		/>
		<CustomFieldsCard :state="custom" :disabled="pending" />
		<template v-if="doc">
			<MCard title="Print"><PrintPreview doctype="Sales Order" :name="doc.name" /></MCard>
			<MCard><AppAttachments doctype="Sales Order" :doc-name="doc.name" /></MCard>
			<MCard><AppAuditLog doctype="Sales Order" :doc-name="doc.name" /></MCard>
		</template>

		<template #side>
			<MCard v-if="customerId" title="Credit"><MKeyValue :items="creditItems" /></MCard>
			<MCard title="Approval route"><MTimeline :steps="route_steps" /></MCard>
		</template>
	</JobPage>
</template>
