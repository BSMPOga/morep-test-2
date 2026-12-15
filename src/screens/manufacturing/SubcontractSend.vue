<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { can } from "../../modules/access/access";
import { formatDate, formatNumber } from "../../shared/format";
import { loadSubcontract, openSubcontracts, sendMaterial } from "./manufacturing.api";
import SubcontractSummary from "./SubcontractSummary.vue";

// MFG.3.1 Send work to a subcontractor: the open subcontracting order (?order=, else the latest open one); Send
// material moves the raw material to the subcontractor's warehouse; then Receive finished goods.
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

const send = useAction(async () => {
	await sendMaterial(order.value!.name);
	await reload();
});
const screenState = computed(() => {
	if (state.value !== "default") return state.value;
	return send.failure.value?.state ?? "default";
});
const order = computed(() => data.value?.order ?? null);
const chain = computed<ChainNode[]>(() => [
	{ job: "Subcontracting order", number: order.value?.name, state: "done" },
	{
		job: "Send material",
		number: order.value?.allSent ? "Sent" : "Not sent yet",
		state: order.value?.allSent ? "done" : "current",
	},
	{ job: "Subcontracting receipt", number: "Not created yet", state: "next" },
]);
const mayStock = computed(() => can("stock", "create"));
</script>

<template>
	<JobPage
		:title="
			order
				? `${formatNumber(order.qty, 0)} ${order.item} at ${order.supplier}`
				: 'Send work to a subcontractor'
		"
		:status-line="
			order
				? `${order.allSent ? 'Material sent' : 'Material not sent yet'} · order of ${formatDate(order.date)}`
				: undefined
		"
		:chain="order ? chain : undefined"
		:state="state === 'empty' ? 'default' : screenState"
		:failure="send.failure.value ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip
				v-if="order"
				:tone="order.allSent ? 'info' : 'warning'"
				:label="order.allSent ? 'Material sent' : 'Not sent yet'"
			/>
		</template>
		<template #actions>
			<MButton
				v-if="order && !order.allSent"
				variant="primary"
				:disabled="!mayStock"
				:loading="send.pending.value"
				@click="send.run()"
				>Send material</MButton
			>
			<MButton
				v-else-if="order"
				variant="primary"
				:to="`/app/production/subcontracting/receive?order=${encodeURIComponent(order.name)}`"
				>Receive finished goods</MButton
			>
		</template>
		<MEmptyState
			v-if="state === 'empty'"
			title="Nothing is out with a subcontractor"
			reason="Open subcontracting orders show here, with what was sent and what is expected back."
		/>
		<SubcontractSummary v-else :order="order" />
	</JobPage>
</template>
