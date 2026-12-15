<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MStateView, MStatusChip, MTimeline } from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { getDocument } from "../../modules/documents/documents.api";
import { useLoad, type ScreenState } from "../../layouts/states";
import { formatDate, formatDateTime, statusLine } from "../../shared/format";

// P2P.4.3 Invoice booked: where the invoice is now. The API keeps no activity log yet, so the steps are the ones
// its own dates prove (created, booked, due).
const route = useRoute();
const name = String(route.params.id);
const { data: doc, state, failure, reload } = useLoad(() => getDocument("Purchase Invoice", name));
const p = computed(() => doc.value?.payload ?? {});
const updatedAt = computed(
	() => (doc.value as unknown as { updatedAt?: string } | null)?.updatedAt ?? doc.value?.createdAt ?? "",
);
const booked = computed(() => doc.value?.docstatus === 1);
const cancelled = computed(() => doc.value?.docstatus === 2);
const label = computed(() => (cancelled.value ? "Cancelled" : booked.value ? "Done" : "Draft"));

const chain = computed<ChainNode[]>(() => [
	{ job: "Supplier invoice", number: name, state: booked.value ? "done" : "current" },
	{
		job: "Payment",
		number: p.value.dueDate ? `Due ${formatDate(String(p.value.dueDate))}` : "Not created yet",
		state: "next",
	},
]);
const steps = computed(() => {
	if (!doc.value) return [];
	const out: { state: "done" | "upcoming" | "current"; text: string }[] = [
		{ state: "done", text: `Draft made · ${formatDateTime(doc.value.createdAt)}` },
	];
	if (booked.value) out.push({ state: "done", text: `Booked · ${formatDateTime(updatedAt.value)}` });
	else out.push({ state: "current", text: "Not booked yet" });
	if (p.value.dueDate) out.push({ state: "upcoming", text: `Pay by ${formatDate(String(p.value.dueDate))}` });
	return out;
});
const screenState = computed<ScreenState>(() => (state.value === "empty" ? "default" : state.value));
onMounted(reload);
</script>

<template>
	<JobPage
		:title="`${name} ${booked ? 'booked' : ''}`.trim()"
		:state="screenState"
		:failure="failure"
		:chain="doc ? chain : undefined"
		:status-line="doc ? statusLine(label, null, updatedAt) : undefined"
		@retry="reload"
	>
		<template #status
			><MStatusChip v-if="doc" :tone="booked ? 'success' : 'neutral'" :label="label"
		/></template>
		<template #actions>
			<MButton
				v-if="doc && !booked && !cancelled"
				variant="primary"
				:to="`/app/finance/supplier-invoices/${encodeURIComponent(name)}/match`"
				>Review and book</MButton
			>
			<MButton v-else variant="primary" to="/app/finance/supplier-invoices">Open next invoice</MButton>
		</template>
		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="This invoice was not found"
			empty-reason="It may have been removed."
		/>
		<MCard v-else-if="doc" title="Where it is"><MTimeline :steps="steps" label="Where it is" /></MCard>
	</JobPage>
</template>
