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
import MMoreDetails from "../../components/morep/MMoreDetails.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTimeline from "../../components/morep/MTimeline.vue";
import { can } from "../../modules/access/access";
import { documentAction, submitDocument } from "../../modules/documents/documents.api";
import { formatDate, formatMoney, statusLine } from "../../shared/format";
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

// O2C.1.2 Take a sales order (all its states: new, partly filled, validation error, blocked by a rule, waiting on
// an approver, success). ?id=<order number> opens a draft; ?quote=<quote number> starts one from a sent quote.
const route = useRoute();
const router = useRouter();
const today = () => new Date().toISOString().slice(0, 10);
const inAWeek = () => new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

const doc = ref<SellingDoc | null>(null);
const loading = ref(false);
const loadFailure = ref<Failure | null>(null);
const customerId = ref("");
const customerName = ref("");
const deliveryDate = ref(inAWeek());
const warehouseId = ref("");
const lines = ref<EditLine[]>([{ itemId: "", qty: "1", rate: "" }]);
const card = ref<CustomerCard | null>(null);

async function load() {
	loading.value = true;
	loadFailure.value = null;
	try {
		const id = typeof route.query.id === "string" ? route.query.id : null;
		const quote = typeof route.query.quote === "string" ? route.query.quote : null;
		if (!id && quote) {
			// Start from a sent quote: its customer and lines, each line remembering its quote row.
			const q = (await loadDoc("Quotation", quote)).payload;
			customerId.value = q.customerId;
			lines.value = q.items.map((l) => ({
				itemId: l.itemId,
				qty: l.qty,
				rate: l.rate ?? "",
				quotationItemId: l.id,
			}));
			return;
		}
		if (!id) return;
		doc.value = await loadDoc("Sales Order", id);
		if (doc.value.docstatus === 1) {
			await router.replace({ path: `/app/sales/orders/${encodeURIComponent(id)}` });
			return;
		}
		const p = doc.value.payload;
		customerId.value = p.customerId;
		deliveryDate.value = p.deliveryDate ?? inAWeek();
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
	transactionDate: doc.value?.payload.transactionDate ?? today(),
	deliveryDate: deliveryDate.value,
	setWarehouseId: warehouseId.value || null,
	items: lines.value.map((l) => ({
		itemId: l.itemId,
		qty: l.qty,
		...(l.rate ? { rate: l.rate } : {}),
		...(l.quotationItemId ? { quotationItemId: l.quotationItemId } : {}),
	})),
});
async function persist() {
	const saved = await saveDoc("Sales Order", doc.value?.name ?? null, body());
	doc.value = saved;
	if (route.query.id !== saved.name) await router.replace({ query: { id: saved.name } });
	return saved;
}
const save = useAction(async () => {
	await persist();
});
const confirm = useAction(async () => {
	const saved = await persist();
	await submitDocument("Sales Order", saved.name);
	await router.push(`/app/sales/orders/${encodeURIComponent(saved.name)}`);
});
const askApproval = useAction(async () => {
	const saved = await persist();
	await documentAction("Sales Order", saved.name, "request-approval");
	doc.value = await loadDoc("Sales Order", saved.name);
});
const approve = useAction(async () => {
	if (!doc.value) return;
	await documentAction("Sales Order", doc.value.name, "approve");
	await router.push(`/app/sales/orders/${encodeURIComponent(doc.value.name)}`);
});

const pending = computed(() => doc.value?.payload.approvalState === "Pending Approval");
const actions = [save, confirm, askApproval, approve];
const failure = computed(
	() => loadFailure.value ?? actions.map((a) => a.failure.value).find((f) => f !== null) ?? null,
);
const state = computed(() => {
	if (loading.value) return "loading" as const;
	if (failure.value) return failure.value.state;
	if (pending.value) return "waiting" as const;
	return "default" as const;
});
const fieldError = (f: string) => actions.map((a) => a.fieldError(f)).find(Boolean);
const lineError = (i: number, f: string) =>
	actions
		.flatMap((a) => a.failure.value?.fieldErrors ?? [])
		.find((e) => new RegExp(`items[.\\[]${i}\\]?\\.${f}$`).test(e.field))?.message;

const status = computed(() =>
	chipFor(doc.value?.payload.approvalState === "Pending Approval" ? "Pending Approval" : "Draft"),
);
const title = computed(() =>
	customerName.value ? `Sales order for ${customerName.value}` : "New sales order",
);
const chain = computed<ChainNode[]>(() => [
	{ job: "Sales order", number: doc.value?.name ?? "Not created yet", state: doc.value ? "current" : "next" },
	{ job: "Dispatch", number: "Not created yet", state: "next" },
	{ job: "Customer invoice", number: "Not created yet", state: "next" },
]);
const currency = computed(() => doc.value?.payload.currency ?? "");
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
			<MButton
				v-if="pending && can('selling', 'approve')"
				variant="primary"
				:loading="approve.pending.value"
				@click="approve.run()"
				>Approve order</MButton
			>
			<MButton v-else-if="!pending" variant="primary" :loading="confirm.pending.value" @click="confirm.run()"
				>Confirm order</MButton
			>
		</template>
		<template #blocked-actions>
			<MButton :loading="askApproval.pending.value" @click="askApproval.run()">Ask for approval</MButton>
		</template>

		<MCard title="Order">
			<div class="grid grid-cols-2 gap-4">
				<MField v-slot="f" label="Customer" :error="fieldError('customerId')">
					<MLinkField
						v-model="customerId"
						doctype="Customer"
						:pick="(o) => !o.disabled"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						:disabled="pending"
					/>
				</MField>
				<MField v-slot="f" label="Deliver by" :error="fieldError('deliveryDate')">
					<MDateInput
						v-model="deliveryDate"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						:disabled="pending"
					/>
				</MField>
			</div>
			<MMoreDetails label="More details">
				<MField v-slot="f" label="Ship from warehouse" :error="fieldError('setWarehouseId')">
					<MLinkField
						v-model="warehouseId"
						doctype="Warehouse"
						:pick="(o) => !o.isGroup && !o.disabled"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</MMoreDetails>
		</MCard>

		<MCard title="Lines">
			<LinesTable v-if="pending && doc" :lines="doc.payload.items" :currency="doc.payload.currency" />
			<LinesEditor v-else v-model="lines" :error-for="lineError" :currency="currency" />
			<p v-if="doc" class="text-right text-heading text-ink">
				Total: {{ formatMoney(doc.payload.grandTotal, doc.payload.currency) }}
			</p>
		</MCard>

		<template #side>
			<MCard v-if="customerId" title="Credit"><MKeyValue :items="creditItems" /></MCard>
			<MCard title="Approval route"><MTimeline :steps="route_steps" /></MCard>
		</template>
	</JobPage>
</template>
