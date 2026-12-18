<script setup lang="ts">
import { computed, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MField, MInput, MLinesTable, MLinkField, MStatusChip } from "../../components/morep";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { toFailure, type Failure, type ScreenState } from "../../layouts/states";
import { formatNumber, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { me } from "../../shell/me";
import { today } from "../../modules/buying/buying";
import { createDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";
import { checked, stockBalance } from "./stock.api";

// INV.1.1 Move stock: a stock entry with purpose Material Transfer, with everything else hidden. The server
// keeps every rule (no backdating, enough stock, batches).
type Line = {
	key: number;
	itemId: string;
	uomId: string;
	hasBatch: boolean;
	qty: string;
	batchId: string;
};
let counter = 0;
const blank = (): Line => ({ key: ++counter, itemId: "", uomId: "", hasBatch: false, qty: "", batchId: "" });
const from = ref("");
const to = ref("");
const lines = ref<Line[]>([blank()]);
const available = ref(new Map<string, string>());

watch(from, async (warehouse) => {
	available.value = new Map();
	if (!warehouse) return;
	try {
		available.value = new Map((await stockBalance(warehouse)).map((r) => [r.itemId, r.balanceQty]));
	} catch {
		// the figures are a help; the server still checks the move
	}
});
async function itemChosen(line: Line) {
	line.batchId = "";
	if (!line.itemId) {
		line.hasBatch = false;
		return;
	}
	const [item] = await optionsByIds("Item", [line.itemId]);
	line.uomId = item?.stockUomId ?? "";
	line.hasBatch = !!item?.hasBatchNo;
	if (!lines.value.some((l) => !l.itemId)) lines.value.push(blank());
}
const availableOf = (line: Line) => {
	const qty = available.value.get(line.itemId);
	return line.itemId && qty !== undefined ? formatNumber(qty, 0) : "";
};

const pending = ref(false);
const failure = ref<Failure | null>(null);
const moved = ref<string | null>(null);
const saved = ref<string | null>(null);
const canCreate = computed(() => can("stock", "create"));
const state = computed<ScreenState>(() =>
	!canCreate.value ? "denied" : failure.value ? failure.value.state : moved.value ? "success" : "default",
);
const fieldError = (path: string) =>
	failure.value?.fieldErrors.find((e) => e.field === path || e.field.endsWith(`.${path}`))?.message;
const lineErrors = computed(() => {
	const out: Record<string, string> = {};
	lines.value.forEach((_, index) => {
		for (const field of ["itemId", "qty", "batchId"]) {
			const message = fieldError(`items.${index}.${field}`);
			if (message) out[`items.${index}.${field}`] = message;
		}
	});
	return out;
});
const columns: LineColumn[] = [
	{ key: "itemId", label: "Item" },
	{ key: "qty", label: "Qty", kind: "quantity", width: "w-28" },
	{
		key: "available",
		label: "Available at From",
		kind: "readonly",
		width: "w-40",
		value: (line: Line) => availableOf(line),
	},
	{ key: "batchId", label: "Batch", width: "w-48" },
];

const filled = computed(() => lines.value.filter((line) => line.itemId));
async function run(send: boolean) {
	pending.value = true;
	failure.value = null;
	try {
		const body = checked("Stock Entry", {
			purpose: "Material Transfer",
			postingDate: today(),
			fromWarehouseId: from.value || null,
			toWarehouseId: to.value || null,
			items: filled.value.map((line) => ({
				itemId: line.itemId,
				sWarehouseId: from.value || null,
				tWarehouseId: to.value || null,
				qty: line.qty,
				uomId: line.uomId || null,
				batchId: line.batchId || null,
			})),
		});
		if (!body) {
			failure.value = {
				state: "validation",
				message:
					!from.value || !to.value
						? "Choose where the stock moves from and to."
						: "Add an item and a quantity.",
				fieldErrors: [],
			};
			return;
		}
		const customBody = custom.body();
		const doc = await createDocument("Stock Entry");
		await saveDraft("Stock Entry", doc.name, { ...body, custom: customBody });
		if (send) {
			await submitDocument("Stock Entry", doc.name);
			moved.value = doc.name;
			lines.value = [blank()];
		} else {
			moved.value = null;
			failure.value = null;
			saved.value = doc.name;
		}
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		pending.value = false;
	}
}
const chain = computed<ChainNode[]>(() => [
	{ job: "Move stock", number: moved.value ?? saved.value, state: moved.value ? "done" : "current" },
]);
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Stock Entry");
</script>

<template>
	<JobPage
		title="Move stock"
		:state="state"
		:failure="failure"
		:chain="chain"
		:status-line="
			moved ? statusLine('Done', me?.name, new Date()) : statusLine('Not sent yet', me?.name, new Date())
		"
	>
		<template #status
			><MStatusChip
				:tone="moved ? 'success' : 'neutral'"
				:label="moved ? 'Done' : saved ? 'Saved' : 'Not sent yet'"
		/></template>
		<template #actions>
			<MButton to="/app/stock/move">Back to transfers</MButton>
			<template v-if="canCreate">
				<MButton :disabled="pending" @click="run(false)">Save for later</MButton>
				<MButton variant="primary" :loading="pending" @click="run(true)">Move</MButton>
			</template>
		</template>
		<template #banner>
			<NextStepBar v-if="moved" :message="`${moved} moved the stock.`" />
		</template>

		<MCard title="From and to">
			<div class="grid gap-4 md:grid-cols-2">
				<MField label="From" required :error="fieldError('fromWarehouseId')">
					<template #default="f">
						<MLinkField
							v-model="from"
							doctype="Warehouse"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:pick="(o) => !o.isGroup && !o.disabled"
						/>
					</template>
				</MField>
				<MField label="To" required :error="fieldError('toWarehouseId')">
					<template #default="f">
						<MLinkField
							v-model="to"
							doctype="Warehouse"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:pick="(o) => !o.isGroup && !o.disabled"
						/>
					</template>
				</MField>
			</div>
		</MCard>

		<MCard title="What moves">
			<MLinesTable v-model="lines" :columns="columns" :errors="lineErrors" caption="What moves">
				<template #cell-itemId="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Item</label>
					<MLinkField
						v-model="line.itemId"
						doctype="Item"
						:id="id"
						:invalid="invalid"
						:described-by="describedBy"
						:pick="(o) => !o.disabled && o.isStockItem !== false"
						@update:model-value="itemChosen(line)"
					/>
				</template>
				<template #cell-qty="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Qty</label>
					<MInput
						v-model="line.qty"
						kind="quantity"
						:id="id"
						:invalid="invalid"
						:described-by="describedBy"
					/>
				</template>
				<template #cell-batchId="{ line, id, invalid, describedBy }">
					<template v-if="line.hasBatch">
						<label :for="id" class="sr-only">Batch</label>
						<MLinkField
							:key="line.itemId"
							v-model="line.batchId"
							doctype="Batch"
							:id="id"
							:invalid="invalid"
							:described-by="describedBy"
							:pick="(o) => o.itemId === line.itemId && !o.disabled"
						/>
					</template>
					<span v-else class="block pt-1 text-muted">—</span>
				</template>
			</MLinesTable>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
