<script setup lang="ts">
import { computed, ref, watch } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MField, MInput, MLinesTable, MLinkField, MStatusChip } from "../../components/morep";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { toFailure, type Failure, type ScreenState } from "../../layouts/states";
import { flags } from "../../shared/flags";
import { formatMoney, formatNumber, statusLine } from "../../shared/format";
import { company, me } from "../../shell/me";
import { today } from "../../modules/buying/buying";
import { createDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { checked, stockBalance } from "./stock.api";

// INV.2.1 Count stock (desktop) and PHONE.2.1 Count a bin (phone): pick a warehouse, enter what is on the shelf for
// each item, and post the count as a stock reconciliation. Held back (flag countReview, CAP-04 and CAP-05): the
// blind count (system quantity hidden while counting) and sending a big variance for approval.
type Line = {
	itemId: string;
	item: string;
	system: string;
	rate: string;
	counted: string;
};
const warehouse = ref("");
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
		lines.value = rows.map((row) => ({
			itemId: row.itemId,
			item: row.itemName || row.item,
			system: row.balanceQty,
			rate: row.valuationRate,
			counted: "",
		}));
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
});

const difference = (line: Line) => (line.counted === "" ? 0 : Number(line.counted) - Number(line.system));
const value = (line: Line) => difference(line) * Number(line.rate);
const net = computed(() => lines.value.reduce((sum, line) => sum + value(line), 0));
const showSystem = computed(() => !flags.countReview || !blind.value || sent.value);
const money = (amount: number) => formatMoney(amount.toFixed(2), company.value?.currency);
const qty = (value: string) => formatNumber(value, 0);

const columns = computed<LineColumn[]>(() => [
	{ key: "item", label: "Item" },
	{ key: "counted", label: "Counted", kind: "quantity", width: "w-36" },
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
		const counted = lines.value.filter((line) => line.counted !== "");
		const body = checked("Stock Reconciliation", {
			purpose: "Stock Reconciliation",
			postingDate: today(),
			items: counted.map((line) => ({
				itemId: line.itemId,
				warehouseId: warehouse.value,
				qty: line.counted,
				valuationRate: line.rate.includes(".") ? Number(line.rate).toFixed(4) : line.rate,
			})),
		});
		if (!body) {
			failure.value = {
				state: "validation",
				message: !warehouse.value
					? "Choose the warehouse you counted."
					: "Enter what you counted for at least one item.",
				fieldErrors: [],
			};
			return;
		}
		const doc = await createDocument("Stock Reconciliation");
		await saveDraft("Stock Reconciliation", doc.name, body);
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
			<MField label="Warehouse" required>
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
		</MCard>

		<MCard v-if="lines.length" title="Counted">
			<MLinesTable
				v-model="lines"
				:columns="columns"
				fixed
				:numbered="false"
				caption="Counted"
				class="max-md:hidden"
			>
				<template #cell-item="{ line }">
					<span class="block truncate py-1" :title="line.item">{{ line.item }}</span>
				</template>
				<template #cell-counted="{ line, id, invalid }">
					<label :for="id" class="sr-only">Counted {{ line.item }}</label>
					<MInput v-model="line.counted" kind="quantity" :id="id" :invalid="invalid" />
				</template>
			</MLinesTable>
			<ul class="flex flex-col gap-2 md:hidden" data-lines>
				<li
					v-for="line in lines"
					:key="line.itemId"
					class="flex flex-col gap-2 rounded-md border border-line p-2"
				>
					<span class="text-body text-ink">{{ line.item }}</span>
					<span v-if="showSystem" class="text-caption text-muted">System {{ qty(line.system) }}</span>
					<MField :label="`Counted ${line.item}`">
						<template #default="f">
							<MInput v-model="line.counted" kind="quantity" :id="f.id" :invalid="f.invalid" />
						</template>
					</MField>
				</li>
			</ul>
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
	</JobPage>
</template>
