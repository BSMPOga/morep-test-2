<script setup lang="ts">
import { computed, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { RouterLink, useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MField,
	MInput,
	MLinesTable,
	MLinkField,
	MStatusChip,
	MStateView,
} from "../../components/morep";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { toFailure, useLoad, type Failure, type ScreenState } from "../../layouts/states";
import { formatNumber, statusLine } from "../../shared/format";
import { me } from "../../shell/me";
import { optionsByIds } from "../../modules/masters/masters.api";
import { getDocument, makeFrom, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { checked, namesOf, payloadOf, rowsOf, type ItemRow } from "./stock.api";

// P2P.7.1 Return goods to a supplier: choose how many of each received line go back; the return is a purchase
// receipt made from the original, with negative quantities. Sending it takes the stock out.
const route = useRoute();
const receipt = ref(typeof route.query.receipt === "string" ? route.query.receipt : "");
const picked = ref("");
// The picker gives the document's id; the screen reads it by name.
watch(picked, async (id) => {
	if (!id) return;
	const [option] = await optionsByIds("Purchase Receipt", [id]);
	if (option) receipt.value = option.name;
});

type Line = {
	rowId: string;
	item: string;
	received: string;
	left: string;
	returning: string;
};
const { data, state, failure, reload } = useLoad(
	async () => {
		const doc = await getDocument("Purchase Receipt", receipt.value);
		const rows = rowsOf(doc);
		const items = await namesOf(
			"Item",
			rows.map((row) => row.itemId),
		);
		return {
			doc,
			lines: rows.map((row): Line => ({
				rowId: String(row.id),
				item: items.get(row.itemId) ?? row.itemId,
				received: row.qty,
				left: String(Number(row.qty) - Number(row.returnedQty ?? 0)),
				returning: "0",
			})),
		};
	},
	(value) => value.lines.every((line) => Number(line.left) <= 0),
);
const lines = ref<Line[]>([]);
const reason = ref("");
watch(data, (value) => {
	lines.value = value ? value.lines.map((line) => ({ ...line })) : [];
});
watch(receipt, (name) => (name ? reload() : undefined), { immediate: true });

const pending = ref(false);
// After the return is sent, the next job is booking the supplier credit (P2P.7.1 → P2P.7.2).
const returned = ref<string | null>(null);
const actionFailure = ref<Failure | null>(null);
const shown = computed<ScreenState>(() => {
	if (actionFailure.value) return actionFailure.value.state;
	if (!receipt.value) return "default";
	return state.value === "empty" ? "blocked" : state.value;
});
const shownFailure = computed<Failure | null>(() =>
	actionFailure.value
		? actionFailure.value
		: state.value === "empty" && receipt.value
			? {
					state: "blocked",
					message: `Everything on ${receipt.value} has already gone back.`,
					fieldErrors: [],
				}
			: failure.value,
);

async function run(send: boolean) {
	pending.value = true;
	actionFailure.value = null;
	try {
		const going = new Map(
			lines.value.filter((l) => Number(l.returning) > 0).map((l) => [l.rowId, l.returning]),
		);
		if (!going.size) {
			actionFailure.value = {
				state: "validation",
				message: "Enter how many go back on at least one line.",
				fieldErrors: [],
			};
			return;
		}
		const customBody = custom.body();
		const draft = await makeFrom("Purchase Receipt", "Purchase Receipt", receipt.value);
		const items = rowsOf(draft)
			.filter((row) => going.has(String(row.returnAgainstItemId)))
			.map((row): ItemRow => ({ ...row, qty: `-${going.get(String(row.returnAgainstItemId))}` }));
		const body = checked("Purchase Receipt", {
			...payloadOf(draft),
			items,
			remarks: reason.value || null,
		});
		if (!body) {
			actionFailure.value = {
				state: "validation",
				message: "Check the quantities: use numbers, up to four decimal places.",
				fieldErrors: [],
			};
			return;
		}
		await saveDraft("Purchase Receipt", draft.name, { ...body, custom: customBody });
		if (send) {
			await submitDocument("Purchase Receipt", draft.name);
			returned.value = draft.name;
		}
	} catch (cause) {
		actionFailure.value = toFailure(cause);
	} finally {
		pending.value = false;
	}
}

const chain = computed<ChainNode[]>(() => [
	{ job: "Goods received", number: receipt.value || null, state: "done" },
	{ job: "Return to supplier", number: null, state: "current" },
	{ job: "Debit note", number: null, state: "next" },
]);
const fmt = (value: string) => formatNumber(value, 0);
const columns: LineColumn[] = [
	{ key: "item", label: "Item" },
	{
		key: "received",
		label: "Received",
		kind: "readonly",
		width: "w-28",
		value: (line: Line) => fmt(line.received),
	},
	{
		key: "left",
		label: "Can go back",
		kind: "readonly",
		width: "w-28",
		value: (line: Line) => fmt(line.left),
	},
	{ key: "returning", label: "Returning", kind: "quantity", width: "w-36" },
];
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Purchase Receipt");
</script>

<template>
	<JobPage
		:title="data ? `Return goods from ${receipt}` : 'Return goods to a supplier'"
		:state="shown"
		:failure="shownFailure"
		:chain="chain"
		:status-line="statusLine(returned ? 'Returned' : 'Not sent yet', me?.name, new Date())"
		@retry="reload"
	>
		<template #status
			><MStatusChip :tone="returned ? 'success' : 'neutral'" :label="returned ? 'Returned' : 'Not sent yet'"
		/></template>
		<template v-if="returned" #banner>
			<NextStepBar
				:message="`Return ${returned} sent. Stock is reduced; book the supplier's credit when it arrives.`"
				:next="{ label: 'Book the supplier credit', to: '/app/buying/supplier-credits/new' }"
			/>
			<p class="text-label">
				<RouterLink
					class="text-brand hover:underline"
					:to="`/app/stock/goods-received/${encodeURIComponent(returned)}`"
					>See return {{ returned }}</RouterLink
				>
			</p>
		</template>
		<template v-if="!returned" #actions>
			<MButton :disabled="pending || !data" @click="run(false)">Save for later</MButton>
			<MButton variant="primary" :loading="pending" :disabled="!data" @click="run(true)"
				>Return goods</MButton
			>
		</template>

		<MCard v-if="!data" title="Which delivery goes back?">
			<MField required label="Goods received">
				<template #default="f">
					<MLinkField
						v-model="picked"
						doctype="Purchase Receipt"
						:pick="(o) => o.docstatus === 1"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						placeholder="Search a goods received number"
					/>
				</template>
			</MField>
		</MCard>
		<MStateView v-if="state === 'loading' && receipt" state="loading" />
		<MCard v-if="data" title="What goes back">
			<MLinesTable v-model="lines" :columns="columns" fixed :numbered="false" caption="What goes back">
				<template #cell-item="{ line }">
					<span class="block truncate py-1" :title="line.item">{{ line.item }}</span>
				</template>
				<template #cell-returning="{ line, id, invalid }">
					<label :for="id" class="sr-only">Returning {{ line.item }}</label>
					<MInput v-model="line.returning" kind="quantity" :id="id" :invalid="invalid" />
				</template>
			</MLinesTable>
			<MField label="Reason">
				<template #default="f">
					<MInput v-model="reason" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
				</template>
			</MField>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
