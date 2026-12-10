<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad, type Failure } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { can } from "../../modules/access/access";
import { formatNumber, statusLine } from "../../shared/format";
import { releaseWorkOrder, workOrderByName, type MaterialLine } from "./manufacturing.api";

// MFG.1.2 Release a work order: the material check first; a shortage blocks Release with the fix beside it.
const route = useRoute();
const name = computed(() => String(route.params.id));
const { data, state, failure, reload } = useLoad(() => workOrderByName(name.value));
onMounted(reload);

const short = computed(() => (data.value?.materials ?? []).filter((line) => line.short > 0));
const released = ref(false);
const release = useAction(async () => {
	await releaseWorkOrder(name.value);
	released.value = true;
	await reload();
});
const isDraft = computed(() => data.value?.doc.docstatus === 0);

const shortage = computed<Failure | null>(() => {
	const line = short.value[0];
	if (!line) return null;
	return {
		state: "blocked",
		fieldErrors: [],
		message: `Material short: ${formatNumber(line.short, 0)} ${line.item} needed, ${formatNumber(line.available, 0)} available${short.value.length > 1 ? `, and ${short.value.length - 1} more short` : ""}. Starting would issue stock that is not there. The work order is saved, not released. Fix: raise a purchase request or move stock from another warehouse. Nobody can override negative stock.`,
	};
});
const screenState = computed(() => {
	if (state.value !== "default") return state.value;
	if (release.failure.value) return release.failure.value.state;
	if (released.value) return "success";
	return shortage.value && isDraft.value ? "blocked" : "default";
});

const chain = computed<ChainNode[]>(() => [
	{ job: "Work order", number: name.value, state: "current" },
	{ job: "Material to line", number: "Not created yet", state: "next" },
]);
const columns: TableColumn<MaterialLine>[] = [
	{ key: "item", label: "Item" },
	{ key: "needed", label: "Needed", kind: "number", width: "w-32", value: (r) => formatNumber(r.needed, 0) },
	{
		key: "available",
		label: "Available",
		kind: "number",
		width: "w-32",
		value: (r) => formatNumber(r.available, 0),
	},
	{ key: "short", label: "Short", kind: "number", width: "w-32", value: (r) => formatNumber(r.short, 0) },
];
</script>

<template>
	<JobPage
		:title="shortage && isDraft ? `${name} cannot start` : released ? `${name} released` : `Release ${name}`"
		:status-line="
			data
				? statusLine(isDraft ? 'Not sent yet' : (data.status ?? ''), undefined, data.doc.createdAt)
				: undefined
		"
		:chain="chain"
		:state="screenState"
		:failure="release.failure.value ?? shortage ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="shortage && isDraft" tone="danger" icon="blocked" label="Blocked" />
			<MStatusChip v-else-if="data && !isDraft" tone="success" :label="data.status" />
		</template>
		<template #actions>
			<MButton v-if="shortage && isDraft" to="/app/r/Material Request/new">Raise purchase request</MButton>
			<MButton v-if="shortage && isDraft" disabled title="Substitute items are set on the BOM row"
				>Use substitute</MButton
			>
			<MButton
				variant="primary"
				:disabled="!isDraft || Boolean(shortage) || !can('manufacturing', 'submit')"
				:loading="release.pending.value"
				@click="release.run()"
				>Release</MButton
			>
		</template>
		<NextStepBar
			v-if="released && !release.failure.value"
			:message="`${name} released. The line can start.`"
			:next="{ label: 'Finish this work order', to: `/app/production/work-orders/${name}/finish` }"
		/>
		<MCard :title="`Materials (BOM ${data?.bom ?? ''})`">
			<MTable
				:columns="columns"
				:rows="data?.materials ?? []"
				row-key="itemId"
				caption="Materials"
				:loading="state === 'loading'"
			/>
		</MCard>
	</JobPage>
</template>
