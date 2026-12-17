<script setup lang="ts">
import { computed, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MField, MLinkField, MStatusChip } from "../../components/morep";
import { useAction } from "../../layouts/states";
import { formatMoney, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { optionsByIds } from "../../modules/masters/masters.api";
import { bookCredit, debitNoteFrom } from "./buying.api";

// P2P.7.2: book the credit for returned goods: pick the supplier invoice, check the lines the debit note takes
// back (negative quantities, as the API makes them), then book it.
const invoice = ref("");
const draft = ref<{ name: string; payload: Record<string, unknown> } | null>(null);
const itemNames = ref<Record<string, string>>({});
const booked = ref(false);
const prepare = useAction(async () => {
	const doc = await debitNoteFrom(invoice.value);
	const p = (doc.payload ?? {}) as Record<string, unknown>;
	const items = (p.items as Record<string, unknown>[]) ?? [];
	const found = await optionsByIds(
		"Item",
		items.map((i) => String(i.itemId)),
	);
	itemNames.value = Object.fromEntries(found.map((o) => [o.id, o.name]));
	draft.value = { name: doc.name, payload: p };
	return doc;
});
const book = useAction(async () => bookCredit(draft.value!.name));
async function bookIt() {
	if (await book.run()) booked.value = true;
}
const items = computed(() => (draft.value?.payload.items as Record<string, string>[]) ?? []);
const currency = computed(() => String(draft.value?.payload.currency ?? "CAD"));
const failure = computed(() => book.failure.value ?? prepare.failure.value);
const state = computed(() => {
	if (!can("accounts", "create")) return "denied" as const;
	if (booked.value) return "success" as const;
	const f = failure.value;
	return f && ["validation", "blocked", "error", "offline"].includes(f.state)
		? f.state
		: ("default" as const);
});
</script>

<template>
	<JobPage
		title="Book the supplier credit"
		:status-line="statusLine(booked ? 'Booked' : 'Not booked yet')"
		:state="state"
		:failure="failure"
	>
		<template #status
			><MStatusChip :tone="booked ? 'success' : 'neutral'" :label="booked ? 'Booked' : 'Not booked yet'"
		/></template>
		<template #actions>
			<MButton
				v-if="!draft"
				variant="primary"
				:disabled="!invoice"
				:loading="prepare.pending.value"
				@click="prepare.run()"
				>Prepare the credit</MButton
			>
			<MButton v-else variant="primary" :disabled="booked" :loading="book.pending.value" @click="bookIt"
				>Book the credit</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="booked && draft"
				message="Credit booked against the supplier's account."
				:next="{
					label: 'Open the debit note',
					to: `/app/r/Purchase%20Invoice/${encodeURIComponent(draft.name)}`,
				}"
			/>
		</template>
		<MCard title="Invoice to credit">
			<MField v-slot="f" label="Supplier invoice" required :error="prepare.fieldError('returnAgainstId')">
				<MLinkField
					v-model="invoice"
					doctype="Purchase Invoice"
					:pick="(o) => o.docstatus === 1"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
					:disabled="!!draft"
				/>
			</MField>
		</MCard>
		<MCard v-if="draft" title="Goods taken back">
			<ul class="flex flex-col">
				<li
					v-for="row in items"
					:key="row.id"
					class="flex justify-between gap-4 border-b border-line py-2 text-body"
				>
					<span>{{ itemNames[row.itemId] ?? row.itemId }} · {{ row.qty }}</span>
					<span>{{ formatMoney(row.amount, currency) }}</span>
				</li>
			</ul>
			<p class="pt-2 text-right text-heading text-ink" data-testid="credit-total">
				Credit {{ formatMoney(draft.payload.grandTotal as string, currency) }}
			</p>
		</MCard>
	</JobPage>
</template>
