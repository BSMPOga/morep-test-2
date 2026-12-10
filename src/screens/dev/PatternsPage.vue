<script setup lang="ts">
import { computed, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { STANDARD_STATES, type ScreenState } from "../../layouts/states";
import {
	MButton,
	MCard,
	MField,
	MInput,
	MKeyValue,
	MStatusChip,
	MTable,
	MTimeline,
} from "../../components/morep";

// /app/dev/patterns: the PT-01 job screen in each of the 9 standard states (D-22), for review and tests.
const state = ref<ScreenState>("default");
const failure = computed(() => {
	if (state.value === "blocked")
		return {
			state: state.value,
			message: "Lakeshore Building Supply is on hold: bank change waiting on Claire.",
			fieldErrors: [],
		};
	if (state.value === "validation")
		return {
			state: state.value,
			message: "Check the highlighted fields.",
			fieldErrors: [{ field: "qty", message: "Enter more than 0." }],
		};
	return null;
});
const rows = [
	{ id: "1", item: "CEM-40 Portland cement 40 kg", qty: "120", rate: "41.67", amount: "5,000.40" },
	{ id: "2", item: "LUM-2x4 SPF 2x4 8 ft", qty: "480", rate: "6.90", amount: "3,312.00" },
];
</script>

<template>
	<div class="flex flex-col">
		<nav aria-label="States" class="flex flex-wrap gap-2 px-8 pt-4">
			<MButton
				v-for="s in STANDARD_STATES"
				:key="s"
				:variant="s === state ? 'primary' : 'tertiary'"
				@click="state = s"
				>{{ s }}</MButton
			>
		</nav>
		<JobPage
			title="Purchase order to Lakeshore Building Supply"
			status-line="Not sent yet · Sophie · 8 Dec 2026, 09:05"
			:state="state === 'partial' || state === 'success' ? 'default' : state"
			:failure="failure"
			waiting-on="Raj"
			:chain="[
				{ job: 'Purchase request', number: 'MR-2026-00412', state: 'done' },
				{ job: 'Purchase order', number: 'PO-2026-00142', state: 'current' },
				{ job: 'Goods received', state: 'next' },
				{ job: 'Supplier invoice', state: 'next' },
			]"
		>
			<template #status
				><MStatusChip
					:label="state === 'success' ? 'Sent' : 'Not sent yet'"
					:tone="state === 'success' ? 'success' : 'neutral'"
			/></template>
			<template #actions>
				<MButton variant="secondary">Preview PDF</MButton>
				<MButton variant="secondary">Save for later</MButton>
				<MButton variant="primary" :disabled="state === 'blocked' || state === 'waiting'"
					>Send for approval</MButton
				>
			</template>
			<template v-if="state === 'success'" #banner>
				<NextStepBar
					message="Order PO-2026-00142 sent to Lakeshore Building Supply."
					:next="{ label: 'Receive goods', to: '/app/stock/arriving' }"
					undo
				/>
			</template>
			<MCard title="Order">
				<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
					<MField v-slot="f" label="Supplier"
						><MInput
							:id="f.id"
							:model-value="state === 'partial' ? '' : 'Lakeshore Building Supply Ltd.'"
							kind="search"
					/></MField>
					<MField
						v-slot="f"
						label="Quantity"
						:error="state === 'validation' ? 'Enter more than 0.' : undefined"
						><MInput
							:id="f.id"
							model-value="0"
							kind="quantity"
							unit="bags"
							:invalid="f.invalid"
							:described-by="f.describedBy"
					/></MField>
				</div>
			</MCard>
			<MCard title="Lines">
				<MTable
					caption="Lines"
					:rows="rows"
					:columns="[
						{ key: 'item', label: 'Item' },
						{ key: 'qty', label: 'Qty', kind: 'number' },
						{ key: 'rate', label: 'Rate CA$', kind: 'number' },
						{ key: 'amount', label: 'Amount CA$', kind: 'number' },
					]"
				/>
			</MCard>
			<template #side>
				<MCard title="Supplier"
					><MKeyValue
						:items="[
							{ label: 'Score', value: 'A · 88 (on time 96%)' },
							{ label: 'Open POs', value: '3 · CA$21,480.00' },
						]"
				/></MCard>
				<MCard title="Approval route"
					><MTimeline
						:steps="[
							{ state: 'current', text: 'Not sent yet · Sophie' },
							{ state: 'upcoming', text: 'Raj approves' },
						]"
				/></MCard>
			</template>
		</JobPage>
	</div>
</template>
