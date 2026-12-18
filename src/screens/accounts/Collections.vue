<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MBanner, MButton, MCard, MSelect, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { makeFrom, pageDocuments } from "../../modules/documents/documents.api";
import { receivable } from "./accounts.api";
import { useAction, useLoad } from "../../layouts/states";
import { formatDate, formatMoney } from "../../shared/format";
import { sum } from "../../modules/money/amounts";
import { isOn } from "../../shared/flags";
import { company } from "../../shell/me";
import { can } from "../../modules/access/access";

// O2C.4.1 Collect what is owed: every customer with an unpaid sales invoice (GET /accounts/receivable), overdue first.
// "Overdue only" narrows it; "Payments received" lists the payments already collected.
// Held back: dunning, reminder fees and last contact (CAP-17, CAP-01, CAP-03). The API has no Dunning document.
const router = useRouter();
interface CustomerRow extends Record<string, unknown> {
	id: string;
	customer: string;
	outstanding: string;
	overdue: string;
	lateTotal: string;
	oldest: string;
	invoiceName: string;
}
const selected = ref<unknown[]>([]);
const VIEWS = [
	{ value: "all", label: "All unpaid" },
	{ value: "overdue", label: "Overdue only" },
	{ value: "received", label: "Payments received" },
];
const view = ref("all");
const money = (value: string) => formatMoney(value, company.value?.currency);

const { data, state, failure, reload } = useLoad(
	async () => {
		const result = await receivable();
		const byCustomer = new Map<
			string,
			{ row: CustomerRow; amounts: string[]; late: string[]; age: number }
		>();
		for (const row of result.rows) {
			if (row.voucherType !== "Sales Invoice" || Number(row.outstanding) <= 0) continue;
			const entry = byCustomer.get(row.partyId) ?? {
				row: {
					id: row.partyId,
					customer: row.party,
					outstanding: "",
					overdue: "",
					lateTotal: "0",
					oldest: "",
					invoiceName: row.voucherNo,
				},
				amounts: [],
				late: [],
				age: -1,
			};
			entry.amounts.push(row.outstanding);
			if (row.dueDate && row.dueDate < result.asOf) entry.late.push(row.outstanding);
			if (row.age > entry.age) {
				entry.age = row.age;
				entry.row.invoiceName = row.voucherNo;
			}
			byCustomer.set(row.partyId, entry);
		}
		const rows = [...byCustomer.values()].map(({ row, amounts, late, age }) => {
			const total = sum(amounts);
			const lateTotal = sum(late);
			return {
				...row,
				total,
				lateTotal,
				outstanding: money(total),
				overdue: Number(lateTotal) > 0 ? money(lateTotal) : "—",
				oldest: Number(lateTotal) > 0 ? `${age} days` : "Not due",
			};
		});
		rows.sort((a, b) => Number(b.lateTotal) - Number(a.lateTotal) || Number(b.total) - Number(a.total));
		return {
			asOf: result.asOf,
			total: sum(rows.map((r) => r.total)),
			late: sum(rows.map((r) => r.lateTotal)),
			rows,
		};
	},
	(value) => value.rows.length === 0,
);

const columns = computed<TableColumn<CustomerRow>[]>(() => [
	{ key: "customer", label: "Customer" },
	{ key: "outstanding", label: "Unpaid", kind: "number" },
	{ key: "overdue", label: "Overdue", kind: "number" },
	{ key: "oldest", label: "Oldest overdue", kind: "number" },
	...(isOn("dunning")
		? [
				{ key: "contact", label: "Last contact", value: () => "—" },
				{ key: "next", label: "Next step", value: () => "—" },
			]
		: []),
]);
const rows = computed(() =>
	((data.value?.rows ?? []) as CustomerRow[]).filter(
		(r) => view.value !== "overdue" || Number(r.lateTotal) > 0,
	),
);
const picked = computed(() => rows.value.find((r) => selected.value.includes(r.id)));

// Payments already collected: submitted Payment Entries.
const received = useLoad(async () => {
	const page = await pageDocuments("Payment Entry", { docstatus: 1, limit: 50 });
	return page.rows.map((row) => ({
		id: row.name,
		name: row.name,
		party: String(row.payload?.partyName ?? row.payload?.party ?? ""),
		date: formatDate(String(row.payload?.postingDate ?? row.date ?? row.createdAt)),
		amount: money(String(row.payload?.paidAmount ?? row.grandTotal ?? "0")),
	}));
});
const showReceived = computed(() => view.value === "received");
const shownRows = computed(() =>
	(showReceived.value ? (received.data.value ?? []) : rows.value) as Record<string, unknown>[],
);
const shownColumns = computed(
	() => (showReceived.value ? receivedColumns : columns.value) as TableColumn<Record<string, unknown>>[],
);
const receivedColumns: TableColumn<Record<string, unknown>>[] = [
	{ key: "name", label: "Payment" },
	{ key: "party", label: "Customer" },
	{ key: "date", label: "Date" },
	{ key: "amount", label: "Amount", kind: "number" },
];
function openRow(row: Record<string, unknown>) {
	if (showReceived.value) void router.push(`/app/finance/collect/${encodeURIComponent(String(row.name))}`);
}

const record = useAction(async (invoice: string) => makeFrom("Payment Entry", "Sales Invoice", invoice));
async function recordPayment() {
	const target = picked.value ?? rows.value[0];
	if (!target) return;
	const draft = await record.run(target.invoiceName);
	if (draft) await router.push(`/app/finance/collect/${encodeURIComponent(draft.name)}`);
}
onMounted(() => {
	void reload();
	void received.reload();
});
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
		:columns="shownColumns"
		:rows="shownRows"
		:state="showReceived ? received.state.value : state"
		:failure="showReceived ? received.failure.value : failure"
		:row-key="showReceived ? 'name' : 'id'"
		:selectable="!showReceived"
		:noun="showReceived ? 'payments received' : 'customers who owe'"
		:empty-title="
			showReceived
				? 'No payments received yet'
				: view === 'overdue'
					? 'Nothing is overdue'
					: 'Nothing is owed'
		"
		:empty-reason="
			showReceived
				? 'Submitted customer payments show here.'
				: 'Customers appear here while a sales invoice is unpaid.'
		"
		@retry="showReceived ? received.reload() : reload()"
		@row-click="openRow"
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
			<div class="w-full sm:w-56">
				<label for="collect-view" class="sr-only">Show</label>
				<MSelect id="collect-view" v-model="view" :options="VIEWS" required />
			</div>
			<MStatusChip
				v-if="!showReceived && data && Number(data.total) > 0"
				:tone="Number(data.late) > 0 ? 'warning' : 'neutral'"
				:label="`${money(data.total)} unpaid · ${money(data.late)} overdue · as of ${asOf}`"
			/>
		</template>
	</ListPage>
	<div v-if="isOn('dunning')" class="mx-auto w-full max-w-content px-4 md:px-8">
		<MCard title="Reminder fees">
			<p class="text-body text-ink">Reminder fees post only when the reminder is submitted.</p>
		</MCard>
	</div>
</template>
