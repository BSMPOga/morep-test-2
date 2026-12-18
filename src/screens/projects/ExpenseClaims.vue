<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { flags } from "../../shared/flags";
import { formatMoney } from "../../shared/format";
import { can } from "../../modules/access/access";
import { company } from "../../shell/me";
import { approveClaim, claimsToApprove, type ExpenseClaimDoc } from "./projects.api";

// PRJ.2.1 Approve expense claims (Figma 26:1693). Approving marks the claim Approved and submits it. The receipt
// column (CAP-21, read by AI) and the policy check column (CAP-62) are held back behind receiptReading and
// expensePolicyChecks.
const { data, state, failure, reload } = useLoad(
	() => claimsToApprove(),
	(claims) => claims.length === 0,
);
onMounted(() => void reload());

const currency = computed(() => company.value?.currency ?? "CAD");
type Line = {
	id: string;
	name: string;
	person: string;
	what: string;
	amount: string;
	doc: ExpenseClaimDoc;
};
const lines = computed<Line[]>(() =>
	(data.value ?? []).map((doc) => ({
		id: doc.row.name,
		name: doc.row.name,
		person: doc.person,
		what:
			(doc.payload.expenses ?? [])
				.map((e) => e.description)
				.filter(Boolean)
				.join(", ") || doc.row.name,
		amount: doc.payload.totalClaimedAmount,
		doc,
	})),
);
const columns = computed<TableColumn<Line>[]>(() => [
	{ key: "person", label: "Person", width: "w-48" },
	{ key: "what", label: "What" },
	{
		key: "amount",
		label: "Amount",
		kind: "number",
		width: "w-40",
		value: (l) => formatMoney(l.amount, currency.value),
	},
	...(flags.expensePolicyChecks
		? [{ key: "check", label: "Check", kind: "status" as const, width: "w-48" }]
		: []),
]);

const selected = ref<unknown[]>([]);
const chosen = computed(() => lines.value.filter((l) => selected.value.includes(l.id)));
const approved = ref(0);
const approve = useAction(async () => {
	let count = 0;
	for (const line of chosen.value) {
		await approveClaim(line.doc);
		count += 1;
	}
	return count;
});
async function onApprove() {
	const count = await approve.run();
	if (count) {
		approved.value = count;
		selected.value = [];
		await reload();
	}
}
const screenState = computed(() => {
	if (approve.failure.value) return approve.failure.value.state;
	return state.value === "empty" ? "default" : state.value;
});
</script>

<template>
	<JobPage
		title="Expense claims to approve"
		:subtitle="flags.expensePolicyChecks ? 'Policy: receipts required over the company limit' : undefined"
		:state="screenState"
		:failure="approve.failure.value ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="data?.length" tone="waiting" :label="String(data.length)" />
		</template>
		<template #actions>
			<MButton
				variant="primary"
				:disabled="!chosen.length || approve.pending.value || !can('projects', 'submit')"
				@click="onApprove"
				>Approve {{ chosen.length || "" }}</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="approved"
				:message="`Approved ${approved} claim${approved === 1 ? '' : 's'}. They are posted to the project expenses.`"
			/>
		</template>

		<MCard title="Claims">
			<MEmptyState
				v-if="state === 'empty'"
				title="No claims to approve"
				reason="Expense claims people send for approval appear here."
			/>
			<MTable
				v-else
				v-model:selected="selected"
				selectable
				:columns="columns"
				:rows="lines"
				:row-label="(l) => `${l.person}: ${l.what}`"
				caption="Expense claims"
			>
				<template #cell-check><MStatusChip tone="success" label="OK" /></template>
			</MTable>
		</MCard>
	</JobPage>
</template>
