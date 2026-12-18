<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { can } from "../../modules/access/access";
import { formatNumber } from "../../shared/format";
import { loadSubcontract, openSubcontracts, receiveFinished } from "./manufacturing.api";
import SubcontractSummary from "./SubcontractSummary.vue";

// MFG.3.2 Receive from the subcontractor: a receipt for the quantity that came back. The API refuses more than is
// left to receive, or than the material that was sent can cover, and says why.
const route = useRoute();
const { data, state, failure, reload } = useLoad(
	async () => {
		const wanted = typeof route.query.order === "string" ? route.query.order : "";
		const name = wanted || (await openSubcontracts())[0]?.name;
		return { order: name ? await loadSubcontract(name) : null };
	},
	(found) => found.order === null,
);
onMounted(reload);

const order = computed(() => data.value?.order ?? null);
const left = computed(() => Math.max((order.value?.qty ?? 0) - (order.value?.receivedQty ?? 0), 0));
const qty = ref("");
watch(left, (value) => {
	if (!qty.value && value > 0) qty.value = String(value);
});
const receipt = ref("");
const received = ref(0);
const receive = useAction(async () => {
	const count = Number(qty.value);
	const posted = await receiveFinished(order.value!.name, count);
	receipt.value = posted.name;
	received.value = count;
	await reload();
});
const screenState = computed(() => {
	if (state.value !== "default") return state.value === "empty" ? "default" : state.value;
	if (receive.failure.value) return receive.failure.value.state;
	return receipt.value ? "success" : "default";
});
const chain = computed<ChainNode[]>(() => [
	{ job: "Subcontracting order", number: order.value?.name, state: "done" },
	{
		job: "Send material",
		number: order.value?.allSent ? "Sent" : "Not sent yet",
		state: order.value?.allSent ? "done" : "current",
	},
	{
		job: "Subcontracting receipt",
		number: receipt.value || "Not created yet",
		state: receipt.value ? "done" : "next",
	},
]);
const blockedNow = computed(() => receive.failure.value?.state === "blocked");
</script>

<template>
	<JobPage
		:title="
			order
				? receipt
					? `${formatNumber(received, 0)} ${order.item} received from ${order.supplier}`
					: `Receive ${order.item} from ${order.supplier}`
				: 'Receive from the subcontractor'
		"
		:chain="order ? chain : undefined"
		:state="screenState"
		:failure="receive.failure.value ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="blockedNow" tone="danger" icon="blocked" label="Blocked" />
			<MStatusChip v-else-if="receipt" tone="success" label="Done" />
		</template>
		<template #actions>
			<MButton
				v-if="order && !receipt"
				variant="primary"
				:disabled="!can('stock', 'create') || left <= 0"
				:loading="receive.pending.value"
				@click="receive.run()"
				>Receive</MButton
			>
		</template>
		<NextStepBar
			v-if="receipt"
			:message="`${formatNumber(received, 0)} ${order?.item ?? ''} received on ${receipt}. Materials used are taken off what the subcontractor holds.`"
			:next="{ label: 'Back to subcontracting', to: '/app/production/subcontracting/send' }"
		/>
		<MEmptyState
			v-if="state === 'empty'"
			title="Nothing to receive"
			reason="No subcontracting order is open."
		/>
		<template v-else>
			<SubcontractSummary :order="order" />
			<div v-if="order && !receipt && left > 0" class="w-side">
				<MField required v-slot="f" label="Quantity received" :error="receive.fieldError('qty')">
					<MInput
						:id="f.id"
						v-model="qty"
						kind="quantity"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
		</template>
	</JobPage>
</template>
