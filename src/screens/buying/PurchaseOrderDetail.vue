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
import { approveOrder, getOrder, rejectOrder, statusTone } from "./buying.api";

// P2P.2.4: the order after it is made: its approval state and what comes next. Sending to the supplier by e-mail
// and portal is held back (CAP-01, CAP-63): flag sendToSupplier.
const route = useRoute();
const router = useRouter();
const name = computed(() => String(route.params.id));
const supplierName = ref("");
const itemNames = ref<Record<string, string>>({});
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
	return doc;
});
onMounted(reload);
const payload = computed(() => (data.value?.payload ?? {}) as Record<string, unknown>);
const items = computed(() => (payload.value.items as Record<string, string>[]) ?? []);
const currency = computed(() => String(payload.value.currency ?? "CAD"));
const status = computed(() => String(payload.value.status ?? payload.value.approvalState ?? "Draft"));
const pendingApproval = computed(() => status.value === "Pending Approval");
const decide = useAction(async (approve: boolean) =>
	approve ? approveOrder(name.value) : rejectOrder(name.value),
);
const decided = ref("");
async function act(approve: boolean) {
	if (await decide.run(approve)) {
		decided.value = approve ? "Approved. Next: receive the goods." : "Sent back to the buyer.";
		await reload();
	}
}
const invoice = useAction(async () => makeFrom("Purchase Invoice", "Purchase Order", name.value));
async function toInvoice() {
	const doc = await invoice.run();
	if (doc) void router.push(`/app/r/Purchase%20Invoice/${encodeURIComponent(doc.name)}`);
}
const chain = computed<ChainNode[]>(() => [
	{ job: "Purchase order", number: name.value, state: "current" },
	{ job: "Goods received", number: "Not created yet", state: "next" },
	{ job: "Supplier invoice", number: "Not created yet", state: "next" },
]);
const pageState = computed(() => (decide.failure.value?.state === "blocked" ? "blocked" : state.value));
const pageFailure = computed(() => decide.failure.value ?? failure.value);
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
			<MButton
				v-if="pendingApproval && can('buying', 'approve')"
				:loading="decide.pending.value"
				@click="act(false)"
				>Reject</MButton
			>
			<MButton
				v-if="pendingApproval && can('buying', 'approve')"
				variant="primary"
				:loading="decide.pending.value"
				@click="act(true)"
				>Approve</MButton
			>
			<MButton
				v-else-if="data?.docstatus === 1 && can('accounts', 'create')"
				variant="primary"
				:loading="invoice.pending.value"
				@click="toInvoice"
				>Create supplier invoice</MButton
			>
		</template>
		<template #banner><NextStepBar v-if="decided" :message="decided" /></template>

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
				<p class="text-body text-muted">
					{{
						pendingApproval
							? "Waiting for a purchase manager to approve."
							: status === "To Receive and Bill"
								? "Approved. Receive the goods, then bill."
								: "Nothing else is waiting on this order."
					}}
				</p>
			</MCard>
		</template>
	</JobPage>
</template>
