<script setup lang="ts">
import { computed, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MLinesTable,
	MLinkField,
	MSelect,
	MStatusChip,
	MTextarea,
} from "../../components/morep";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { toFailure, type Failure, type ScreenState } from "../../layouts/states";
import { flags } from "../../shared/flags";
import { formatMoney, formatNumber, statusLine } from "../../shared/format";
import { company, me } from "../../shell/me";
import { leaf, today } from "../../modules/buying/buying";
import { optionsByIds } from "../../modules/masters/masters.api";
import { STOCK_RECONCILIATION_PURPOSES } from "../../shared/stock";
import { createDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { checked, stockBalance } from "./stock.api";

// INV.2.1 Count stock (desktop) and PHONE.2.1 Count a bin (phone): pick a warehouse, enter what is on the shelf for
// each item, and post the count as a stock reconciliation. Held back (flag countReview, CAP-04 and CAP-05): the
// blind count (system quantity hidden while counting) and sending a big variance for approval.
// The header and line fields follow the classic Stock Reconciliation: purpose (a count or opening stock), posting
// date, difference account and cost center; each line an item, counted qty, valuation rate and batch. Lines start from
// the warehouse's balances; items with no stock there (opening stock) are added as new lines.
type Line = {
	key: string;
	itemId: string;
	item: string;
	// From the balance; a line added by hand has none.
	fromBalance: boolean;
	hasBatch: boolean;
	hasSerial: boolean;
	// One serial number per line (commas also split), for serial-numbered items.
	serials: string;
	system: string;
	rate: string;
	counted: string;
	batchId: string;
};
let counter = 0;
const newLine = (): Line => ({
	key: `new-${++counter}`,
	itemId: "",
	item: "",
	fromBalance: false,
	hasBatch: false,
	hasSerial: false,
	serials: "",
	system: "0",
	rate: "",
	counted: "",
	batchId: "",
});
const warehouse = ref("");
const purpose = ref<(typeof STOCK_RECONCILIATION_PURPOSES)[number]>("Stock Reconciliation");
const postingDate = ref(today());
const expenseAccountId = ref("");
const costCenterId = ref("");
const purposes = STOCK_RECONCILIATION_PURPOSES.map((value) => ({ value, label: value }));
const lines = ref<Line[]>([]);
const loading = ref(false);
const blind = ref(false);
const sent = ref(false);

watch(warehouse, async (id) => {
	lines.value = [];
	if (!id) return;
	loading.value = true;
	try {
		const rows = await stockBalance(id);
		const items = await optionsByIds(
			"Item",
			rows.map((row) => row.itemId),
		);
		const batched = new Set(items.filter((item) => item.hasBatchNo).map((item) => item.id));
		const serialised = new Set(items.filter((item) => item.hasSerialNo).map((item) => item.id));
		lines.value = rows.map((row) => ({
			key: row.itemId,
			itemId: row.itemId,
			item: row.itemName || row.item,
			fromBalance: true,
			hasBatch: batched.has(row.itemId),
			hasSerial: serialised.has(row.itemId),
			serials: "",
			system: row.balanceQty,
			rate: row.valuationRate,
			counted: "",
			batchId: "",
		}));
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
});

async function itemChosen(line: Line) {
	line.batchId = "";
	line.serials = "";
	const [item] = line.itemId ? await optionsByIds("Item", [line.itemId]) : [];
	line.item = item?.name ?? "";
	line.hasBatch = Boolean(item?.hasBatchNo);
	line.hasSerial = Boolean(item?.hasSerialNo);
}

const difference = (line: Line) => (line.counted === "" ? 0 : Number(line.counted) - Number(line.system));
const value = (line: Line) => difference(line) * Number(line.rate);
const net = computed(() => lines.value.reduce((sum, line) => sum + value(line), 0));
const showSystem = computed(() => !flags.countReview || !blind.value || sent.value);
const money = (amount: number) => formatMoney(amount.toFixed(2), company.value?.currency);
const qty = (value: string) => formatNumber(value, 0);

const columns = computed<LineColumn[]>(() => [
	{ key: "item", label: "Item" },
	{ key: "counted", label: "Counted", kind: "quantity", width: "w-32" },
	{ key: "rate", label: "Valuation rate", kind: "quantity", width: "w-36" },
	{ key: "batchId", label: "Batch", width: "w-44" },
	{ key: "serialNos", label: "Serial numbers", width: "w-52" },
	...(showSystem.value
		? ([
				{
					key: "system",
					label: "System",
					kind: "readonly",
					width: "w-28",
					value: (line: Line) => qty(line.system),
				},
				{
					key: "difference",
					label: "Difference",
					kind: "readonly",
					width: "w-28",
					value: (line: Line) => (line.counted === "" ? "" : qty(String(difference(line)))),
				},
				{
					key: "value",
					label: "Value",
					kind: "readonly",
					width: "w-36",
					value: (line: Line) => (line.counted === "" ? "" : money(value(line))),
				},
			] as LineColumn[])
		: []),
]);

const pending = ref(false);
const failure = ref<Failure | null>(null);
const posted = ref<string | null>(null);
const fieldError = (path: string) =>
	failure.value?.fieldErrors.find((e) => e.field === path || e.field.endsWith(`.${path}`))?.message;
const counted = computed(() => lines.value.filter((line) => line.itemId && line.counted !== ""));
const lineErrors = computed(() => {
	const out: Record<string, string> = {};
	for (const field of ["itemId", "qty", "valuationRate", "batchId", "serialNos"]) {
		counted.value.forEach((line, index) => {
			const message = fieldError(`items.${index}.${field}`);
			const key = {
				itemId: "item",
				qty: "counted",
				valuationRate: "rate",
				batchId: "batchId",
				serialNos: "serialNos",
			}[field];
			if (message) out[`items.${lines.value.indexOf(line)}.${key}`] = message;
		});
	}
	return out;
});
const state = computed<ScreenState>(() => {
	if (failure.value) return failure.value.state;
	if (posted.value) return "success";
	if (sent.value) return "waiting";
	if (loading.value) return "loading";
	return "default";
});

async function run() {
	pending.value = true;
	failure.value = null;
	try {
		const body = checked("Stock Reconciliation", {
			purpose: purpose.value,
			postingDate: postingDate.value,
			expenseAccountId: expenseAccountId.value || null,
			costCenterId: costCenterId.value || null,
			items: counted.value.map((line) => ({
				itemId: line.itemId,
				warehouseId: warehouse.value,
				qty: line.counted,
				valuationRate: line.rate.includes(".") ? Number(line.rate).toFixed(4) : line.rate,
				batchId: line.batchId || null,
				serialNos: line.hasSerial ? line.serials : [],
			})),
		});
		if (!body) {
			failure.value = {
				state: "validation",
				message: !warehouse.value
					? "Choose the warehouse you counted."
					: !postingDate.value
						? "Enter the posting date."
						: counted.value.some((line) => line.rate === "")
							? "Enter a valuation rate for every counted item."
							: "Enter what you counted for at least one item.",
				fieldErrors: [],
			};
			return;
		}
		const customBody = custom.body();
		const doc = await createDocument("Stock Reconciliation");
		await saveDraft("Stock Reconciliation", doc.name, { ...body, custom: customBody });
		if (flags.countReview) {
			sent.value = true;
			posted.value = null;
			draftName.value = doc.name;
			return;
		}
		await submitDocument("Stock Reconciliation", doc.name);
		posted.value = doc.name;
		draftName.value = doc.name;
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		pending.value = false;
	}
}
const draftName = ref<string | null>(null);
const chain = computed<ChainNode[]>(() => [
	{ job: "Stock count", number: draftName.value, state: posted.value ? "done" : "current" },
	...(flags.countReview ? [{ job: "Variance approval", number: null, state: "next" as const }] : []),
]);
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Stock Reconciliation");
</script>

<template>
	<JobPage
		title="Count stock"
		:state="state"
		:failure="failure"
		:chain="chain"
		waiting-on="the person who approves count differences"
		:status-line="
			statusLine(posted ? 'Done' : sent ? 'Waiting for review' : 'Counting', me?.name, new Date())
		"
	>
		<template #status>
			<MStatusChip
				:tone="posted ? 'success' : sent ? 'waiting' : 'info'"
				:label="posted ? 'Done' : sent ? 'Waiting for review' : 'Counting'"
			/>
		</template>
		<template #actions>
			<MButton to="/app/stock/count">Back to counts</MButton>
			<MButton v-if="flags.countReview" :disabled="sent" @click="blind = !blind"
				>Blind count {{ blind ? "on" : "off" }}</MButton
			>
			<MButton variant="primary" class="max-md:hidden" :loading="pending" :disabled="sent" @click="run">{{
				flags.countReview ? "Send count for review" : "Post count"
			}}</MButton>
		</template>
		<template #banner>
			<NextStepBar v-if="posted" :message="`${posted} posted. The stock now shows what you counted.`" />
		</template>

		<MCard title="Where are you counting?">
			<div class="grid gap-4 md:grid-cols-3">
				<MField label="Warehouse" required :error="fieldError('warehouseId')">
					<template #default="f">
						<MLinkField
							v-model="warehouse"
							doctype="Warehouse"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:pick="(o) => !o.isGroup && !o.disabled"
						/>
					</template>
				</MField>
				<MField v-slot="f" label="Purpose" required :error="fieldError('purpose')">
					<MSelect
						v-model="purpose"
						:id="f.id"
						:options="purposes"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Posting date" required :error="fieldError('postingDate')">
					<MDateInput v-model="postingDate" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
				</MField>
				<MField
					v-slot="f"
					label="Difference account"
					:help="
						purpose === 'Opening Stock'
							? 'Blank uses Temporary Opening.'
							: 'Blank uses the company\'s stock adjustment account.'
					"
					:error="fieldError('expenseAccountId')"
				>
					<MLinkField
						v-model="expenseAccountId"
						doctype="Account"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						:pick="(o) => leaf(o) && o.accountType !== 'Stock'"
					/>
				</MField>
				<MField v-slot="f" label="Cost center" :error="fieldError('costCenterId')">
					<MLinkField
						v-model="costCenterId"
						doctype="Cost Center"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						:pick="leaf"
					/>
				</MField>
			</div>
		</MCard>

		<MCard v-if="warehouse && !loading" title="Counted">
			<MLinesTable
				v-model="lines"
				:columns="columns"
				:new-line="newLine"
				:min-lines="0"
				:errors="lineErrors"
				add-label="Add an item"
				:numbered="false"
				caption="Counted"
				class="max-md:hidden"
			>
				<template #cell-item="{ line, id, invalid, describedBy }">
					<span v-if="line.fromBalance" class="block truncate py-1" :title="line.item">{{ line.item }}</span>
					<template v-else>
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
				</template>
				<template #cell-counted="{ line, id, invalid }">
					<label :for="id" class="sr-only">Counted {{ line.item }}</label>
					<MInput v-model="line.counted" kind="quantity" :id="id" :invalid="invalid" />
				</template>
				<template #cell-rate="{ line, id, invalid }">
					<label :for="id" class="sr-only">Valuation rate {{ line.item }}</label>
					<MInput v-model="line.rate" kind="quantity" :id="id" :invalid="invalid" />
				</template>
				<template #cell-batchId="{ line, id, invalid, describedBy }">
					<template v-if="line.hasBatch">
						<label :for="id" class="sr-only">Batch {{ line.item }}</label>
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
				<template #cell-serialNos="{ line, id, invalid, describedBy }">
					<template v-if="line.hasSerial">
						<label :for="id" class="sr-only">Serial numbers {{ line.item }}</label>
						<MTextarea
							v-model="line.serials"
							:id="id"
							:rows="2"
							placeholder="One per line"
							:invalid="invalid"
							:described-by="describedBy"
						/>
					</template>
					<span v-else class="block pt-1 text-muted">—</span>
				</template>
			</MLinesTable>
			<ul class="flex flex-col gap-2 md:hidden" data-lines>
				<li
					v-for="line in lines"
					:key="line.key"
					class="flex flex-col gap-2 rounded-md border border-line p-2"
				>
					<span class="text-body text-ink">{{ line.item }}</span>
					<span v-if="showSystem" class="text-caption text-muted">System {{ qty(line.system) }}</span>
					<MField v-if="!line.fromBalance" v-slot="f" label="Item">
						<MLinkField
							v-model="line.itemId"
							doctype="Item"
							:id="f.id"
							:pick="(o) => !o.disabled && o.isStockItem !== false"
							@update:model-value="itemChosen(line)"
						/>
					</MField>
					<MField :label="`Counted ${line.item}`">
						<template #default="f">
							<MInput v-model="line.counted" kind="quantity" :id="f.id" :invalid="f.invalid" />
						</template>
					</MField>
					<MField v-slot="f" :label="`Valuation rate ${line.item}`">
						<MInput v-model="line.rate" kind="quantity" :id="f.id" />
					</MField>
					<MField v-if="line.hasBatch" v-slot="f" :label="`Batch ${line.item}`">
						<MLinkField
							:key="line.itemId"
							v-model="line.batchId"
							doctype="Batch"
							:id="f.id"
							:pick="(o) => o.itemId === line.itemId && !o.disabled"
						/>
					</MField>
					<MField v-if="line.hasSerial" v-slot="f" :label="`Serial numbers ${line.item}`">
						<MTextarea v-model="line.serials" :id="f.id" :rows="2" placeholder="One per line" />
					</MField>
				</li>
			</ul>
			<MButton class="md:hidden" @click="lines = [...lines, newLine()]">Add an item</MButton>
			<p v-if="showSystem" class="text-right text-heading text-ink">Net difference {{ money(net) }}</p>
			<p v-else class="text-caption text-muted">
				System quantities appear only after the count is sent; counters never see them (blind count).
			</p>
		</MCard>

		<template #footer>
			<div class="md:hidden">
				<MButton variant="primary" size="touch" block :loading="pending" :disabled="sent" @click="run">{{
					flags.countReview ? "Send count for review" : "Post count"
				}}</MButton>
			</div>
		</template>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
