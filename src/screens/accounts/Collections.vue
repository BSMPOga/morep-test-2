<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MBanner, MButton, MCard, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { makeFrom } from "../../modules/documents/documents.api";
import { receivable } from "./accounts.api";
import { useAction, useLoad } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";
import { sum } from "../../modules/money/amounts";
import { isOn } from "../../shared/flags";
import { company } from "../../shell/me";
import { can } from "../../modules/access/access";

// O2C.4.1 Collect what is owed: overdue sales invoices grouped by customer (GET /accounts/receivable).
// Held back: dunning, reminder fees and last contact (CAP-17, CAP-01, CAP-03). The API has no Dunning document.
const router = useRouter();
interface CustomerRow extends Record<string, unknown> {
	id: string;
	customer: string;
	overdue: string;
	oldest: string;
	invoiceName: string;
}
const selected = ref<unknown[]>([]);

const { data, state, failure, reload } = useLoad(
	async () => {
		const result = await receivable();
		const byCustomer = new Map<string, CustomerRow & { amounts: string[]; age: number }>();
		for (const row of result.rows) {
			if (row.voucherType !== "Sales Invoice" || Number(row.outstanding) <= 0) continue;
			if (!row.dueDate || row.dueDate >= result.asOf) continue;
			const entry = byCustomer.get(row.partyId) ?? {
				id: row.partyId,
				customer: row.party,
				overdue: "",
				oldest: "",
				invoiceName: row.voucherNo,
				amounts: [],
				age: -1,
			};
			entry.amounts.push(row.outstanding);
			if (row.age > entry.age) {
				entry.age = row.age;
				entry.invoiceName = row.voucherNo;
			}
			byCustomer.set(row.partyId, entry);
		}
		const rows = [...byCustomer.values()]
			.map((r) => ({ ...r, total: sum(r.amounts), oldest: `${r.age} days` }))
			.sort((a, b) => Number(b.total) - Number(a.total));
		return {
			asOf: result.asOf,
			total: sum(rows.map((r) => r.total)),
			rows: rows.map((r) => ({ ...r, overdue: formatMoney(r.total, company.value?.currency) })),
		};
	},
	(value) => value.rows.length === 0,
);

const columns = computed<TableColumn<CustomerRow>[]>(() => [
	{ key: "customer", label: "Customer" },
	{ key: "overdue", label: "Overdue", kind: "number" },
	{ key: "oldest", label: "Oldest", kind: "number" },
	...(isOn("dunning")
		? [
				{ key: "contact", label: "Last contact", value: () => "—" },
				{ key: "next", label: "Next step", value: () => "—" },
			]
		: []),
]);
const rows = computed(() => (data.value?.rows ?? []) as CustomerRow[]);
const picked = computed(() => rows.value.find((r) => selected.value.includes(r.id)));

const record = useAction(async (invoice: string) => {
	const draft = await makeFrom("Payment Entry", "Sales Invoice", invoice);
	return draft;
});
async function recordPayment() {
	const target = picked.value ?? rows.value[0];
	if (!target) return;
	const draft = await record.run(target.invoiceName);
	if (draft) await router.push(`/app/r/Payment%20Entry/${encodeURIComponent(draft.name)}`);
}
onMounted(reload);
const asOf = computed(() => (data.value ? formatDate(data.value.asOf) : ""));
</script>

<template>
	<div v-if="record.failure.value" class="mx-auto w-full max-w-content px-4 pt-4 md:px-8 md:pt-8">
		<MBanner
			:type="record.failure.value.state === 'blocked' ? 'blocked' : 'warning'"
			:message="record.failure.value.message"
		/>
	</div>
	<ListPage
		v-model:selected="selected"
		title="Collections"
		:columns="columns"
		:rows="rows"
		:state="state"
		:failure="failure"
		row-key="id"
		selectable
		noun="customers with overdue invoices"
		empty-title="Nothing is overdue"
		empty-reason="Customers appear here when an invoice passes its due date."
		@retry="reload"
	>
		<template #actions>
			<MButton v-if="isOn('dunning')" disabled>Send reminders</MButton>
			<MButton
				variant="primary"
				:disabled="!rows.length || record.pending.value || !can('accounts', 'create')"
				@click="recordPayment"
				>Record a payment</MButton
			>
		</template>
		<template #filters>
			<MStatusChip
				v-if="data?.total && Number(data.total) > 0"
				tone="warning"
				:label="`${formatMoney(data.total, company?.currency)} overdue`"
			/>
			<p v-if="data" class="text-label text-muted">Overdue by customer · as of {{ asOf }}</p>
		</template>
	</ListPage>
	<div v-if="isOn('dunning')" class="mx-auto w-full max-w-content px-4 md:px-8">
		<MCard title="Reminder fees">
			<p class="text-body text-ink">Reminder fees post only when the reminder is submitted.</p>
		</MCard>
	</div>
</template>
