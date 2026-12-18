<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { can } from "../../modules/access/access";
import { formatNumber, statusLine } from "../../shared/format";
import { finishWorkOrder, workOrderByName } from "./manufacturing.api";

// MFG.2.2 Finish a work order: a Manufacture stock entry for the quantity made, then the order is done.
const route = useRoute();
const name = computed(() => String(route.params.id));
const { data, state, failure, reload } = useLoad(() => workOrderByName(name.value));
onMounted(reload);

const left = computed(() => Math.max((data.value?.qty ?? 0) - (data.value?.producedQty ?? 0), 0));
const qty = ref("");
watch(left, (value) => {
	if (!qty.value && value > 0) qty.value = String(value);
});

const entry = ref("");
const madeQty = ref(0);
const finish = useAction(async () => {
	const made = Number(qty.value);
	const posted = await finishWorkOrder(name.value, made);
	entry.value = posted.name;
	madeQty.value = made;
	await reload();
});
const done = computed(() => Boolean(entry.value));
const complete = computed(() => data.value?.status === "Completed");
const screenState = computed(() => {
	if (state.value !== "default") return state.value;
	if (finish.failure.value) return finish.failure.value.state;
	return done.value ? "success" : "default";
});
const chain = computed<ChainNode[]>(() => [
	{ job: "Work order", number: name.value, state: done.value || complete.value ? "done" : "current" },
	{
		job: "Manufacture",
		number: entry.value || "Not created yet",
		state: done.value ? "done" : "next",
	},
]);
const mayFinish = computed(() => can("stock", "create") && left.value > 0 && data.value?.doc.docstatus === 1);
</script>

<template>
	<JobPage
		:title="done || complete ? `${name} finished` : `Finish ${name}`"
		:status-line="data ? statusLine(data.status, undefined, data.doc.createdAt) : undefined"
		:chain="chain"
		:state="screenState"
		:failure="finish.failure.value ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="done || complete" tone="success" label="Done" />
			<MStatusChip v-else-if="data" tone="info" :label="data.status" />
		</template>
		<template #actions>
			<MButton
				v-if="!done"
				variant="primary"
				:disabled="!mayFinish"
				:loading="finish.pending.value"
				:title="
					mayFinish
						? undefined
						: 'Release the work order and move its material first, or you may not post stock'
				"
				@click="finish.run()"
				>Finish {{ qty || 0 }}</MButton
			>
		</template>
		<NextStepBar
			v-if="done"
			:message="`${formatNumber(madeQty, 0)} ${data?.item ?? ''} made. Stock entry ${entry} posted: finished goods in, materials out of work in progress.`"
			:next="{ label: 'Back to the schedule', to: '/app/production/plan' }"
		/>
		<MCard title="What was made">
			<MKeyValue
				:items="[
					{ label: 'Item', value: data?.item ?? '' },
					{ label: 'Ordered', value: formatNumber(data?.qty ?? 0, 0) },
					{ label: 'Made so far', value: formatNumber(data?.producedQty ?? 0, 0) },
					{ label: 'Material on the line', value: formatNumber(data?.transferredQty ?? 0, 0) },
				]"
			/>
			<div v-if="!done && left > 0" class="mt-4 w-side">
				<MField required v-slot="f" label="Quantity made" :error="finish.fieldError('qty')">
					<MInput
						:id="f.id"
						v-model="qty"
						kind="quantity"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
		</MCard>
	</JobPage>
</template>
