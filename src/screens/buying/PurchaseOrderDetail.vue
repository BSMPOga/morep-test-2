<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MKeyValue, MStatusChip } from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { useAction, useLoad } from "../../layouts/states";
import { formatDate, formatMoney, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { makeFrom } from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";
import { getOrder, statusTone } from "./buying.api";
import WorkflowButtons from "../../components/ui/WorkflowButtons.vue";
import type { WorkflowInfo } from "../../modules/documents/documents.api";

// P2P.2.4: the order after it is made: its approval state and what comes next. Sending to the supplier by e-mail
// and portal is held back (CAP-01, CAP-63): flag sendToSupplier.
const route = useRoute();
const router = useRouter();
const name = computed(() => String(route.params.id));
const supplierName = ref("");
const itemNames = ref<Record<string, string>>({});
const hasStockItems = ref(true);
const { data, state, failure, reload } = useLoad(async () => {
	const doc = await getOrder(name.value);
	const p = (doc.payload ?? {}) as Record<string, unknown>;
	const items = (p.items as Record<string, unknown>[]) ?? [];
	const [supplier, found] = await Promise.all([
		p.supplierId ? optionsByIds("Supplier", [String(p.supplierId)]) : Promise.resolve([]),
		optionsByIds(
			"Item",
			items.map((i) => String(i.itemId)),
		),
	]);
	supplierName.value = supplier[0]?.name ?? "";
	itemNames.value = Object.fromEntries(found.map((o) => [o.id, o.name]));
	// An item whose stock flag is not given counts as stock, so Receive goods is never hidden by a missing field.
	hasStockItems.value = found.length === 0 || found.some((o) => o.isStockItem !== false);
	return doc;
});
onMounted(reload);
const payload = computed(() => (data.value?.payload ?? {}) as Record<string, unknown>);
const items = computed(() => (payload.value.items as Record<string, string>[]) ?? []);
const currency = computed(() => (payload.value.currency as string | undefined) || undefined);
// Approval runs on the workflow engine: its state names a draft's status; its actions are the buttons.
const workflow = ref<WorkflowInfo | null>(null);
const flowState = computed(() => (data.value?.docstatus === 0 ? workflow.value?.state?.name : undefined));
const status = computed(() =>
	String(flowState.value ?? payload.value.status ?? payload.value.approvalState ?? "Draft"),
);
const pendingApproval = computed(
	() =>
		payload.value.approvalState === "Pending Approval" ||
		(Boolean(flowState.value) && flowState.value !== "Draft"),
);
const decided = ref("");
async function stepped(action: string) {
	decided.value = action;
	await reload();
}
const invoice = useAction(async () => makeFrom("Purchase Invoice", "Purchase Order", name.value));
async function toInvoice() {
	const doc = await invoice.run();
	if (doc) void router.push(`/app/r/Purchase%20Invoice/${encodeURIComponent(doc.name)}`);
}
const received = computed(() => Number(payload.value.perReceived ?? 0));
const billed = computed(() => Number(payload.value.perBilled ?? 0));
const submitted = computed(() => data.value?.docstatus === 1);
const isDraft = computed(() => data.value?.docstatus === 0 && !pendingApproval.value);
const canReceive = computed(() => submitted.value && received.value < 100 && can("stock", "create"));
const canBill = computed(() => submitted.value && billed.value < 100 && can("accounts", "create"));
const progress = (done: number) => (done >= 100 ? "Done" : done > 0 ? `${done}% done` : "Not created yet");
// No item on the order keeps stock (Maintain Stock off): the API counts it as received, there is nothing to receive.
const nothingToReceive = computed(() => submitted.value && !hasStockItems.value);
const chain = computed<ChainNode[]>(() => [
	{ job: "Purchase order", number: name.value, state: received.value > 0 ? "done" : "current" },
	{
		job: "Goods received",
		number: nothingToReceive.value ? "Not needed" : progress(received.value),
		state: received.value >= 100 ? "done" : received.value > 0 ? "current" : "next",
	},
	{ job: "Supplier invoice", number: progress(billed.value), state: billed.value >= 100 ? "done" : "next" },
]);
const nextStep = computed(() => {
	if (pendingApproval.value) return "Waiting for a purchase manager to approve.";
	if (isDraft.value) return "Not sent yet. Continue the order, then send it for approval.";
	if (data.value?.docstatus === 2) return "This order was cancelled.";
	if (nothingToReceive.value)
		return billed.value < 100
			? "Nothing to receive: no item on this order keeps stock. Next: create the supplier invoice."
			: "Billed. Nothing to receive: no item on this order keeps stock.";
	if (received.value < 100 && billed.value < 100) return "Approved. Receive the goods, then bill.";
	if (received.value < 100) return "Billed. Receive the rest of the goods.";
	if (billed.value < 100) return "Goods received. Create the supplier invoice.";
	return "Received and billed. Nothing else is waiting on this order.";
});
const pageState = state;
const pageFailure = failure;
</script>

<template>
	<JobPage
		:title="supplierName ? `Purchase order to ${supplierName}` : 'Purchase order'"
		:status-line="statusLine(status, undefined, data?.createdAt)"
		:chain="chain"
		:state="pageState"
		:failure="pageFailure"
		@retry="reload"
	>
		<template #status><MStatusChip :tone="statusTone(status)" :label="status" /></template>
		<template #actions>
			<WorkflowButtons
				v-if="data"
				doctype="Purchase Order"
				:name="name"
				@loaded="workflow = $event"
				@done="stepped"
			/>
			<MButton
				v-if="isDraft && can('buying', 'create')"
				variant="primary"
				:to="`/app/buying/purchase-orders/new?id=${encodeURIComponent(name)}`"
				>Continue the order</MButton
			>
			<MButton
				v-if="canReceive"
				:variant="received < 100 ? 'primary' : 'secondary'"
				:to="`/app/stock/receive/${encodeURIComponent(name)}`"
				>Receive goods</MButton
			>
			<MButton
				v-if="canBill"
				:variant="canReceive ? 'secondary' : 'primary'"
				:loading="invoice.pending.value"
				@click="toInvoice"
				>Create supplier invoice</MButton
			>
		</template>
		<template #banner><NextStepBar v-if="decided" :message="`${decided}: done. ${nextStep}`" /></template>

		<MCard title="Order">
			<MKeyValue
				:items="[
					{ label: 'Supplier', value: supplierName },
					{ label: 'Deliver by', value: formatDate(payload.scheduleDate as string) },
					{ label: 'Received', value: `${payload.perReceived ?? 0}%` },
					{ label: 'Billed', value: `${payload.perBilled ?? 0}%` },
				]"
			/>
		</MCard>
		<MCard title="Lines">
			<ul class="flex flex-col">
				<li
					v-for="row in items"
					:key="row.id"
					class="flex justify-between gap-4 border-b border-line py-2 text-body"
				>
					<span>{{ itemNames[row.itemId] ?? row.itemId }} · {{ row.qty }}</span>
					<span>{{ formatMoney(row.amount, currency) }}</span>
				</li>
			</ul>
			<p class="pt-2 text-right text-heading text-ink">
				Total {{ formatMoney(payload.grandTotal as string, currency) }}
			</p>
		</MCard>
		<template #side>
			<MCard title="Next">
				<p class="text-body text-muted">{{ nextStep }}</p>
			</MCard>
		</template>
	</JobPage>
</template>
