<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MMoreDetails,
	MSelect,
	MStateView,
	MStatusChip,
	MTable,
} from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { showToast } from "../../components/morep/toast";
import { formatNumber, statusLine } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { can } from "../../modules/access/access";
import { makeFrom } from "../../modules/documents/documents.api";
import {
	downloadPdf,
	explain,
	loadDispatch,
	rowsOf,
	str,
	submitDispatch,
	touched,
	type DispatchView,
} from "./stock-operations.api";

// O2C.2.2 Dispatch to the customer: the delivery note made from the pick list. "Dispatch" submits it (the stock
// leaves); "Print delivery slip" opens its PDF. Carrier, driver and departure are held back behind the
// dispatchCarrier flag: the delivery note has no such fields (api-gaps.md).
const route = useRoute();
const router = useRouter();
const name = computed(() => String(route.params.id ?? ""));
const {
	data,
	failure: loadFailure,
	state: loadState,
	reload,
} = useLoad<DispatchView>(() => loadDispatch(name.value));
onMounted(reload);
watch(name, reload);

const carrier = ref("");
const driver = ref("");
const leavesOn = ref("");
const leavesAt = ref("09:00");
const CARRIERS = ["Morep truck 1", "Morep truck 2", "Morep truck 3", "Customer collects"].map((label) => ({
	value: label,
	label,
}));

const sent = computed(() => (data.value?.doc.docstatus ?? 0) >= 1);
const done = ref(false);
const send = useAction(async () => {
	const view = data.value!;
	view.doc = await submitDispatch(view.doc.name);
	done.value = true;
	showToast(`${view.doc.name} dispatched.`);
	await reload();
});
const makeShipment = useAction(async () => {
	const shipment = await makeFrom("Shipment", "Delivery Note", name.value);
	await router.push(`/app/stock/dispatches/${encodeURIComponent(shipment.name)}`);
});
const canSend = computed(() => can("stock", "submit"));
const canCreateShipment = computed(() => sent.value && can("stock", "create"));

type Line = { id: string; item: string; qty: string; warehouse: string };
const lines = computed<Line[]>(() =>
	data.value
		? rowsOf(data.value.doc).map((r) => ({
				id: str(r.id),
				item: data.value!.items[str(r.itemId)] ?? "",
				qty: formatNumber(str(r.qty), 0),
				warehouse: "",
			}))
		: [],
);
const columns: TableColumn<Line>[] = [
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Quantity", kind: "number", width: "w-32" },
];

const title = computed(() =>
	data.value ? `Dispatch to ${data.value.customer || data.value.doc.name}` : "Dispatch",
);
const chip = computed(() =>
	sent.value
		? { tone: "success" as const, label: "Sent" }
		: { tone: "neutral" as const, label: "Not sent yet" },
);
const line = computed(() =>
	data.value ? statusLine(chip.value.label, null, touched(data.value.doc)) : undefined,
);
const chain = computed<ChainNode[]>(() => {
	const v = data.value;
	if (!v) return [];
	return [
		...(v.salesOrder
			? [
					{
						job: "Sales order",
						number: v.salesOrder,
						state: "done" as const,
						to: `/app/r/Sales Order/${v.salesOrder}`,
					},
				]
			: []),
		...(v.pickList
			? [
					{
						job: "Pick list",
						number: v.pickList,
						state: "done" as const,
						to: `/app/stock/pick/${v.pickList}`,
					},
				]
			: []),
		{ job: "Dispatch", number: v.doc.name, state: "current" as const },
		{ job: "Customer invoice", number: "Not created yet", state: "next" as const },
	];
});

const state = computed<ScreenState>(() => {
	if (loadState.value !== "default") return loadState.value;
	const f = makeShipment.failure.value ?? send.failure.value;
	if (f) return f.state;
	if (done.value) return "success";
	return "default";
});
const failure = computed(() =>
	explain(makeShipment.failure.value ?? send.failure.value ?? loadFailure.value),
);
</script>

<template>
	<JobPage
		:title="title"
		:status-line="line"
		:chain="chain"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="data" :tone="chip.tone" :label="chip.label" />
		</template>
		<template #actions>
			<template v-if="data && state !== 'empty'">
				<MButton @click="downloadPdf('Delivery Note', data.doc.name)">Print delivery slip</MButton>
				<MButton
					v-if="canCreateShipment"
					variant="secondary"
					:loading="makeShipment.pending.value"
					@click="makeShipment.run()"
				>
					Create dispatch
				</MButton>
				<MButton v-if="!sent && canSend" variant="primary" :loading="send.pending.value" @click="send.run()">
					Dispatch
				</MButton>
			</template>
		</template>

		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="Nothing to dispatch here"
			empty-reason="This delivery does not exist or has been removed."
		/>
		<template v-else-if="data">
			<NextStepBar
				v-if="state === 'success'"
				:message="`${data.doc.name} is on its way to ${data.customer}.`"
				:next="{ label: 'Invoice what was dispatched', to: '/app/sales/ready-to-invoice' }"
			/>
			<MCard v-if="isOn('dispatchCarrier')" title="Dispatch">
				<div class="grid gap-4 md:grid-cols-3">
					<MField v-slot="f" label="Carrier">
						<MSelect :id="f.id" v-model="carrier" :options="CARRIERS" placeholder="Choose a carrier" />
					</MField>
					<MField v-slot="f" label="Driver">
						<MInput :id="f.id" v-model="driver" />
					</MField>
					<MField v-slot="f" label="Leaves at">
						<div class="flex gap-2">
							<div class="min-w-0 flex-1"><MDateInput :id="f.id" v-model="leavesOn" /></div>
							<div class="w-24 shrink-0"><MInput v-model="leavesAt" aria-label="Time" /></div>
						</div>
					</MField>
				</div>
				<MMoreDetails label="More details">
					<p class="text-label text-muted">
						More details: transporter, vehicle number, LR number and date, delivery trip, packing slips,
						installation note required, project, instructions.
					</p>
				</MMoreDetails>
			</MCard>
			<MCard title="What goes on the truck">
				<MTable :columns="columns" :rows="lines" caption="Delivery items" row-key="id" />
			</MCard>
		</template>
	</JobPage>
</template>
