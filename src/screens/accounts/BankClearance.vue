<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MDateInput, MField, MLinkField, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { searchOptions } from "../../modules/masters/masters.api";
import { toFailure, type Failure } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";
import { today } from "../../modules/buying/buying";

// Bank clearance (the classic Bank Clearance tool): the payments posted to a bank account in a period, each given the
// date it cleared the bank. GET /accounts/bank-clearance lists them; POST saves the changed dates.
interface Voucher {
	paymentDocument: string;
	paymentEntryId: string;
	name: string;
	postingDate: string;
	referenceNo: string | null;
	debit: string;
	credit: string;
	clearanceDate: string | null;
}
const bankAccountId = ref("");
const fromDate = ref(`${today().slice(0, 8)}01`);
const toDate = ref(today());
const vouchers = ref<(Voucher & { id: string })[]>([]);
const dates = ref<Record<string, string>>({});
const loading = ref(false);
const saving = ref(false);
const loaded = ref(false);
const failure = ref<Failure | null>(null);
const notice = ref("");
const canSave = computed(() => can("accounts", "write"));
const changed = computed(() =>
	vouchers.value.filter((row) => (dates.value[row.paymentEntryId] ?? "") !== (row.clearanceDate ?? "")),
);

async function load() {
	if (!bankAccountId.value) {
		failure.value = { state: "validation", message: "Choose the bank account to clear.", fieldErrors: [] };
		return;
	}
	loading.value = true;
	failure.value = null;
	notice.value = "";
	try {
		const query = new URLSearchParams({
			bankAccountId: bankAccountId.value,
			fromDate: fromDate.value,
			toDate: toDate.value,
		});
		const rows = await apiRequest<Voucher[]>(`/accounts/bank-clearance?${query}`, { auth: true });
		vouchers.value = rows.map((row) => ({ ...row, id: row.paymentEntryId }));
		dates.value = Object.fromEntries(rows.map((row) => [row.paymentEntryId, row.clearanceDate ?? ""]));
		loaded.value = true;
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

async function save() {
	saving.value = true;
	failure.value = null;
	try {
		const entries = changed.value.map((row) => ({
			paymentDocument: row.paymentDocument,
			paymentEntryId: row.paymentEntryId,
			clearanceDate: dates.value[row.paymentEntryId] || null,
		}));
		await apiRequest("/accounts/bank-clearance", { auth: true, body: { entries } });
		const count = entries.length;
		await load();
		notice.value = `Clearance dates saved for ${count} payment${count === 1 ? "" : "s"}.`;
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		saving.value = false;
	}
}

const columns: TableColumn<Voucher & { id: string }>[] = [
	{ key: "postingDate", label: "Date", width: "w-32", value: (row) => formatDate(row.postingDate) },
	{ key: "name", label: "Payment", kind: "code", value: (row) => `${row.paymentDocument} · ${row.name}` },
	{ key: "referenceNo", label: "Reference", value: (row) => row.referenceNo ?? "—" },
	{ key: "debit", label: "Paid in", kind: "number", width: "w-32", value: (row) => formatMoney(row.debit) },
	{
		key: "credit",
		label: "Paid out",
		kind: "number",
		width: "w-32",
		value: (row) => formatMoney(row.credit),
	},
	{ key: "clearanceDate", label: "Cleared on", width: "w-48" },
];

// Starts on the first enabled bank account.
onMounted(async () => {
	try {
		bankAccountId.value = (await searchOptions("Bank Account", {})).find((o) => !o.disabled)?.id ?? "";
	} catch {
		// The picker still works.
	}
});
</script>

<template>
	<JobPage
		title="Bank clearance"
		status-line="Record the date each payment cleared the bank"
		:state="failure ? failure.state : 'default'"
		:failure="failure"
		@retry="load"
	>
		<template #actions>
			<MButton v-if="canSave" variant="primary" :loading="saving" :disabled="!changed.length" @click="save"
				>Save {{ changed.length || "" }} date{{ changed.length === 1 ? "" : "s" }}</MButton
			>
		</template>
		<template #banner>
			<MBanner v-if="notice" type="success" :message="notice" />
		</template>

		<MCard title="Which payments?">
			<div class="grid gap-4 md:grid-cols-3">
				<MField v-slot="f" label="Bank account" required>
					<MLinkField v-model="bankAccountId" doctype="Bank Account" :id="f.id" :pick="(o) => !o.disabled" />
				</MField>
				<MField v-slot="f" label="From date" required>
					<MDateInput v-model="fromDate" :id="f.id" />
				</MField>
				<MField v-slot="f" label="To date" required>
					<MDateInput v-model="toDate" :id="f.id" />
				</MField>
			</div>
			<div class="mt-4 flex justify-end">
				<MButton :loading="loading" @click="load">Show payments</MButton>
			</div>
		</MCard>

		<MCard v-if="loaded" title="Payments">
			<MTable :columns="columns" :rows="vouchers" row-key="id" caption="Payments" :loading="loading">
				<template #cell-clearanceDate="{ row }">
					<label :for="`clear-${row.id}`" class="sr-only">Cleared on, {{ row.name }}</label>
					<MDateInput
						:id="`clear-${row.id}`"
						:model-value="dates[row.paymentEntryId] ?? ''"
						:disabled="!canSave"
						@update:model-value="(value) => (dates[row.paymentEntryId] = value)"
					/>
				</template>
				<template #empty>
					<p class="text-body text-muted">No payments to clear in this period.</p>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
