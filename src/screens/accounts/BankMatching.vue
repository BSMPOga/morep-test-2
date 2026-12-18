<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import ListPage from "../../layouts/ListPage.vue";
import { MBanner, MButton, MDialog, MField, MLinkField, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { importStatement, reconcile, unmatchedBankLines, type BankLine } from "./accounts.api";
import { useAction, useLoad } from "../../layouts/states";
import { formatDate, formatMoney, formatNumber } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { can } from "../../modules/access/access";

// R2R.1.1 Match bank lines: unreconciled bank transactions with the API's best suggestion (same amount or reference).
// Nothing is matched until the person confirms. Held back (CAP-22): matching rules and the "Why" explanations.
interface Row extends Record<string, unknown> {
	id: string;
	date: string;
	description: string;
	amount: string;
	suggestion: string;
	why: string;
	tone: "success" | "warning" | "neutral";
}
const message = ref("");
const importing = ref(false);
const bankAccountId = ref("");
const csv = ref("");

const { data, state, failure, reload } = useLoad(unmatchedBankLines, (v) => v.lines.length === 0);
const lines = computed(() => data.value?.lines ?? []);
const rows = computed<Row[]>(() =>
	lines.value.map((line: BankLine) => {
		const s = line.suggestion;
		return {
			id: line.name,
			date: formatDate(line.date),
			description: line.description || line.name,
			amount: `${Number(line.amount) > 0 ? "+" : ""}${formatNumber(line.amount)}`,
			suggestion: s ? s.name : "No suggestion",
			why: !s
				? "Needs you"
				: s.rank >= 3
					? "Amount + reference"
					: s.rank === 2
						? "Reference"
						: "Exact amount",
			tone: !s ? "neutral" : s.rank >= 2 ? "success" : "warning",
		};
	}),
);
const columns: TableColumn<Row>[] = [
	{ key: "date", label: "Date", width: "w-32" },
	{ key: "description", label: "Bank description" },
	{ key: "amount", label: "Amount", kind: "number" },
	{ key: "suggestion", label: "Suggestion" },
	{ key: "why", label: "Why", kind: "status" },
];
const suggested = computed(() => lines.value.filter((l) => l.suggestion));

const confirm = useAction(async () => {
	let done = 0;
	for (const line of suggested.value) {
		await reconcile(line.name, [
			{ paymentDocument: line.suggestion!.paymentDocument, paymentEntryId: line.suggestion!.paymentEntryId },
		]);
		done += 1;
	}
	return done;
});
async function confirmAll() {
	message.value = "";
	const done = await confirm.run();
	if (done !== undefined) message.value = `${done} bank line${done === 1 ? "" : "s"} matched.`;
	await reload();
}

const doImport = useAction(() => importStatement(bankAccountId.value, csv.value));
async function readFile(event: Event) {
	const file = (event.target as HTMLInputElement).files?.[0];
	csv.value = file ? await file.text() : "";
}
async function runImport() {
	const result = await doImport.run();
	if (result) {
		importing.value = false;
		message.value = `Statement imported: ${result.imported ?? 0} new, ${result.skipped ?? 0} skipped.`;
		await reload();
	}
}
onMounted(reload);
</script>

<template>
	<div v-if="message || confirm.failure.value" class="mx-auto w-full max-w-content px-4 pt-4 md:px-8 md:pt-8">
		<MBanner v-if="message" type="success" :message="message" />
		<MBanner
			v-else-if="confirm.failure.value"
			:type="confirm.failure.value.state === 'blocked' ? 'blocked' : 'warning'"
			:message="confirm.failure.value.message"
		/>
	</div>
	<ListPage
		title="Bank matching"
		:columns="columns"
		:rows="rows"
		:state="state"
		:failure="failure"
		row-key="id"
		noun="bank lines"
		empty-title="Every bank line is matched"
		empty-reason="New statement lines appear here after an import."
		@retry="reload"
	>
		<template #actions>
			<MStatusChip v-if="lines.length" tone="warning" :label="`${lines.length} to match`" />
			<MButton :disabled="!can('accounts', 'submit')" @click="importing = true">Import statement</MButton>
			<MButton v-if="isOn('bankRules')" disabled>Rules</MButton>
			<MButton
				variant="primary"
				:disabled="!suggested.length || confirm.pending.value || !can('accounts', 'write')"
				@click="confirmAll"
				>Confirm {{ suggested.length }} suggested {{ suggested.length === 1 ? "match" : "matches" }}</MButton
			>
		</template>
		<template #cell-why="{ row }">
			<MStatusChip :tone="row.tone as 'success'" :label="String(row.why)" />
		</template>
	</ListPage>
	<p class="mx-auto w-full max-w-content px-4 text-label text-muted md:px-8">
		Suggestions come from amount and reference. Nothing is matched until you confirm. Every confirmation is
		logged with your name.
	</p>
	<MDialog
		v-model:open="importing"
		title="Import a bank statement"
		description="A CSV with Date, Description, Deposit, Withdrawal, Reference Number and Transaction ID columns."
	>
		<MField required label="Bank account" :error="doImport.fieldError('bankAccountId')" v-slot="f">
			<MLinkField v-model="bankAccountId" doctype="Bank Account" :id="f.id" :invalid="f.invalid" />
		</MField>
		<MField required label="Statement file (CSV)" :error="doImport.fieldError('csv')" v-slot="f">
			<input :id="f.id" type="file" accept=".csv,text/csv" class="text-body" @change="readFile" />
		</MField>
		<MBanner
			v-if="doImport.failure.value?.state === 'blocked'"
			type="blocked"
			:message="doImport.failure.value.message"
		/>
		<template #actions>
			<MButton @click="importing = false">Cancel</MButton>
			<MButton variant="primary" :disabled="doImport.pending.value" @click="runImport">Import</MButton>
		</template>
	</MDialog>
</template>
