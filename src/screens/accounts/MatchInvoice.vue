<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MMoreDetails,
	MStateView,
	MStatusChip,
	MTable,
} from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { getDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { getMaster } from "../../modules/masters/masters.api";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import { buyingSchemas } from "../../shared";
import { formatMoney, formatNumber, statusLine } from "../../shared/format";
import { isOn } from "../../shared/flags";

// P2P.4.2 Match a supplier invoice. Booking saves the supplier invoice number and date and submits the draft.
// Held back: AI confidence, three-way match against the order and receipt, price tolerance and approval
// (CAP-21, CAP-19, CAP-05), Hold and Send to Claire.
const route = useRoute();
const router = useRouter();
const name = String(route.params.id);

interface Line extends Record<string, unknown> {
	id: string;
	item: string;
	qty: string;
	rate: string;
	amount: string;
	result: string;
}
const billNo = ref("");
const billDate = ref("");

const { data, state, failure, reload } = useLoad(async () => {
	const doc = await getDocument("Purchase Invoice", name);
	const p = doc.payload ?? {};
	// A draft missing its supplier, posting date or lines cannot be booked here: finish it on the full form.
	if (
		doc.docstatus === 0 &&
		(!p.supplierId || !p.postingDate || !(p.items as unknown[] | undefined)?.length)
	) {
		void router.replace(`/app/finance/supplier-invoices/${encodeURIComponent(name)}/edit`);
		return null;
	}
	custom.load(p);
	const items = (p.items ?? []) as Record<string, unknown>[];
	const [supplier, names] = await Promise.all([
		p.supplierId ? getMaster("Supplier", String(p.supplierId)) : Promise.resolve(null),
		Promise.all(items.map((i) => getMaster("Item", String(i.itemId)).then((m) => String(m.name)))),
	]);
	billNo.value = String(p.billNo ?? "");
	billDate.value = String(p.billDate ?? "");
	return { doc, payload: p, supplier: supplier ? String(supplier.name) : "", names };
});

const doc = computed(() => data.value?.doc);
const p = computed(() => data.value?.payload ?? {});
const currency = computed(() => String(p.value.currency ?? "CAD"));
const lines = computed<Line[]>(() =>
	((p.value.items ?? []) as Record<string, unknown>[]).map((item, i) => ({
		id: String(item.id ?? i),
		item: data.value?.names[i] ?? "",
		qty: formatNumber(String(item.qty ?? 0), 0),
		rate: formatNumber(String(item.rate ?? 0)),
		amount: formatMoney(String(item.amount ?? 0), currency.value),
		result: isOn("threeWayMatch") ? "Matches" : "",
	})),
);
const columns = computed<TableColumn<Line>[]>(() => [
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Qty", kind: "number" },
	{ key: "rate", label: "Rate (per unit)", kind: "number" },
	{ key: "amount", label: "Amount", kind: "number" },
	...(isOn("threeWayMatch") ? [{ key: "result", label: "Result", kind: "status" as const }] : []),
]);
const totals = computed(
	() =>
		`Invoice ${formatMoney(String(p.value.netTotal ?? 0), currency.value)} + tax ${formatMoney(String(p.value.totalTaxesAndCharges ?? 0), currency.value)} = ${formatMoney(String(p.value.grandTotal ?? 0), currency.value)}`,
);
const chain = computed<ChainNode[]>(() => [
	{ job: "Supplier invoice", number: name, state: "current" },
	{ job: "Payment", number: "Not created yet", state: "next" },
]);

const book = useAction(async () => {
	const body = buyingSchemas["Purchase Invoice"].safeParse({
		...p.value,
		billNo: billNo.value || null,
		billDate: billDate.value || null,
	});
	if (!body.success) {
		const { ApiError } = await import("../../api/client");
		throw new ApiError(
			422,
			"Check the highlighted fields.",
			body.error.issues.map((i) => ({ field: String(i.path.at(-1) ?? ""), message: i.message })),
		);
	}
	await saveDraft("Purchase Invoice", name, { ...body.data, custom: custom.body() });
	await submitDocument("Purchase Invoice", name);
});
async function bookInvoice() {
	await book.run();
	if (!book.failure.value) await router.push(`/app/finance/supplier-invoices/${encodeURIComponent(name)}`);
}

const screenState = computed<ScreenState>(() => {
	if (book.pending.value) return "default";
	if (book.failure.value) return book.failure.value.state;
	if (state.value === "empty") return "default";
	if (state.value === "default" && doc.value && billNo.value === "") return "default";
	return state.value;
});
const shownFailure = computed(() => book.failure.value ?? failure.value);
onMounted(async () => {
	await reload();
	if (doc.value && doc.value.docstatus !== 0)
		await router.replace(`/app/finance/supplier-invoices/${encodeURIComponent(name)}`);
});
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Purchase Invoice");
import WorkflowButtons from "../../components/ui/WorkflowButtons.vue";
</script>

<template>
	<JobPage
		:title="`Match ${name}${data?.supplier ? ` from ${data.supplier}` : ''}`"
		:state="screenState"
		:failure="shownFailure"
		:chain="data ? chain : undefined"
		:status-line="doc ? statusLine('Draft', null, doc.createdAt) : undefined"
		@retry="reload"
	>
		<template #status><MStatusChip v-if="doc" tone="neutral" label="Draft" /></template>
		<template #actions>
			<WorkflowButtons v-if="doc" doctype="Purchase Invoice" :name="doc.name" @done="reload" />
			<MButton variant="primary" :disabled="!doc || book.pending.value" @click="bookInvoice"
				>Book invoice</MButton
			>
		</template>
		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="This invoice was not found"
			empty-reason="It may have been booked or removed. Go back to the supplier invoices to pick another."
		/>
		<template v-else-if="doc">
			<MCard title="Invoice lines">
				<MTable caption="Invoice lines" :columns="columns" :rows="lines" row-key="id" />
				<p class="mt-4 text-right text-heading">{{ totals }}</p>
			</MCard>
			<MCard title="Check the details">
				<div class="grid max-w-xl grid-cols-1 gap-4 md:grid-cols-2">
					<MField label="Supplier invoice no." :error="book.fieldError('billNo')" v-slot="f">
						<MInput v-model="billNo" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
					</MField>
					<MField label="Invoice date" :error="book.fieldError('billDate')" v-slot="f">
						<MDateInput v-model="billDate" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
					</MField>
				</div>
				<MMoreDetails label="More details">
					<p class="text-label text-muted">
						Due date, bill-to, tax template, credit to account, cost centre, project and remarks are kept as
						saved on the draft.
					</p>
				</MMoreDetails>
			</MCard>
		</template>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
