<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MKeyValue,
	MLinkField,
	MMoreDetails,
	MSelect,
	MStatusChip,
} from "../../components/morep";
import { getDocument, pageDocuments } from "../../modules/documents/documents.api";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { useAction, useLoad, type Failure } from "../../layouts/states";
import { formatMoney, statusLine } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { purchaseOrderSchema } from "../../shared/buying";
import { liveTotals } from "../../modules/buying/buying";
import { getCompany } from "../../modules/company/company.api";
import { can } from "../../modules/access/access";
import {
	draftOrderFromRequest,
	getOrder,
	orderFromQuotation,
	requestApproval,
	savePurchaseOrder,
} from "./buying.api";

// P2P.2.3: one order screen. Default, empty, partially filled, validation, blocked, waiting and success all come
// from what is typed and what the API answers. Held back: quote comparison and supplier score (CAP-32, CAP-18).
const route = useRoute();
const request = computed(() => (route.query.request as string | undefined) ?? "");
// From "Compare supplier quotes" (P2P.2.2 → P2P.2.3) the order is drafted from the chosen quote.
const quote = computed(() => (route.query.quote as string | undefined) ?? "");
// A draft saved for later, opened again from its order screen (?id=name).
const resume = computed(() => (route.query.id as string | undefined) ?? "");
const draftName = ref<string | null>(null);
const number = ref<string | null>(null);
const currency = ref("");
const companyCurrency = ref("");
const form = reactive({
	supplierId: "",
	scheduleDate: "",
	transactionDate: new Date().toISOString().slice(0, 10),
	setWarehouseId: "",
	paymentTermsTemplateId: "",
	items: [] as Record<string, string>[],
});
const taxes = ref<Record<string, unknown>[]>([]);
const clientErrors = ref<Failure | null>(null);
const sentTo = ref<string | null>(null);

const prefill = useLoad(async () => {
	if (!request.value && !quote.value && !resume.value) return null;
	const doc = resume.value
		? await getOrder(resume.value)
		: quote.value
			? await orderFromQuotation(quote.value)
			: await draftOrderFromRequest(request.value);
	const p = (doc.payload ?? {}) as Record<string, unknown>;
	custom.load(p);
	draftName.value = doc.name;
	number.value = doc.name;
	currency.value = (p.currency as string) || currency.value;
	form.supplierId = (p.supplierId as string) ?? "";
	form.scheduleDate = (p.scheduleDate as string) ?? "";
	form.setWarehouseId = (p.setWarehouseId as string) ?? "";
	form.paymentTermsTemplateId = (p.paymentTermsTemplateId as string) ?? "";
	taxes.value = (p.taxes as Record<string, unknown>[]) ?? [];
	form.items = ((p.items as Record<string, unknown>[]) ?? []).map((r) => ({
		itemId: String(r.itemId ?? ""),
		qty: String(r.qty ?? ""),
		rate: String(r.rate ?? ""),
		uomId: String(r.uomId ?? ""),
		materialRequestItemId: String(r.materialRequestItemId ?? ""),
	}));
	return doc;
});
onMounted(async () => {
	const company = await getCompany().catch(() => null);
	if (company) currency.value = companyCurrency.value = company.currency;
	await prefill.reload();
	if (!form.items.length) addLine();
});

const addLine = () =>
	form.items.push({ itemId: "", qty: "1", rate: "", uomId: "", materialRequestItemId: "" });
const removeLine = (i: number) => form.items.splice(i, 1);

// Get items from a submitted material request, supplier quotation or another purchase order: its lines are added
// to this order (an empty first line is replaced), and its supplier is taken when none is picked yet.
const SOURCES = ["Material Request", "Supplier Quotation", "Purchase Order"].map((value) => ({
	value,
	label: value,
}));
const source = ref("");
const sourceDoc = ref("");
const sourceDocs = ref<{ value: string; label: string }[]>([]);
watch(source, async (doctype) => {
	sourceDoc.value = "";
	sourceDocs.value = [];
	if (!doctype) return;
	const page = await pageDocuments(doctype, { docstatus: 1, limit: 50 }).catch(() => ({ rows: [] }));
	sourceDocs.value = page.rows.map((row) => ({
		value: row.name,
		label: row.supplier ? `${row.name} · ${row.supplier}` : row.name,
	}));
});
const getItems = useAction(async () => {
	const doc = await getDocument(source.value, sourceDoc.value);
	const p = (doc.payload ?? {}) as Record<string, unknown>;
	const lines = ((p.items as Record<string, unknown>[]) ?? []).map((r) => ({
		itemId: String(r.itemId ?? ""),
		qty: String(r.qty ?? "1"),
		rate: String(r.rate ?? ""),
		uomId: String(r.uomId ?? ""),
		materialRequestItemId: String(
			source.value === "Material Request" ? (r.id ?? "") : (r.materialRequestItemId ?? ""),
		),
	}));
	if (form.items.length === 1 && !form.items[0]!.itemId) form.items.splice(0, 1);
	form.items.push(...lines);
	if (!form.supplierId && p.supplierId) form.supplierId = String(p.supplierId);
	if (!form.scheduleDate && p.scheduleDate) form.scheduleDate = String(p.scheduleDate);
	if (!form.setWarehouseId && p.setWarehouseId) form.setWarehouseId = String(p.setWarehouseId);
	sourceDoc.value = "";
});

// A supplier billing in another currency with no Currency Exchange row: the API names the pair, and the rate is
// typed here (or added in Currency Exchange). A new supplier starts over.
const rateFor = ref<{ from: string; to: string } | null>(null);
const rate = ref("");
watch(
	() => form.supplierId,
	() => {
		rateFor.value = null;
		rate.value = "";
	},
);
const body = computed(() => ({
	supplierId: form.supplierId,
	transactionDate: form.transactionDate,
	scheduleDate: form.scheduleDate,
	setWarehouseId: form.setWarehouseId || null,
	paymentTermsTemplateId: form.paymentTermsTemplateId || null,
	currency: rateFor.value?.from ?? (companyCurrency.value === currency.value ? null : currency.value),
	conversionRate: rateFor.value && rate.value.trim() ? rate.value.trim() : null,
	taxes: taxes.value,
	items: form.items.map((r) => ({
		itemId: r.itemId,
		qty: r.qty,
		rate: r.rate || null,
		uomId: r.uomId || null,
		materialRequestItemId: r.materialRequestItemId || null,
	})),
}));
const totals = computed(() => liveTotals(body.value));
const lineAmount = (i: number) => totals.value.items[i]?.amount.toFixed(2) ?? "0.00";

// Validate with the shared schema before sending; the API's 422 and 400 answers come back through useAction.
function validate(): boolean {
	const result = purchaseOrderSchema.safeParse(body.value);
	if (result.success) {
		clientErrors.value = null;
		return true;
	}
	clientErrors.value = {
		state: "validation",
		message: "Check the highlighted fields.",
		fieldErrors: result.error.issues.map((i) => ({
			field: i.path.filter((p) => typeof p === "string").join("."),
			message: i.message,
		})),
	};
	return false;
}
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Purchase Order");
const save = useAction(async () =>
	savePurchaseOrder(draftName.value, { ...body.value, custom: custom.body() }),
);
const send = useAction(async () => {
	const doc = await savePurchaseOrder(draftName.value, { ...body.value, custom: custom.body() });
	draftName.value = doc.name;
	return requestApproval(doc.name);
});
const saved = ref(false);
async function saveForLater() {
	saved.value = false;
	if (!validate()) return;
	const doc = await save.run();
	if (doc) {
		draftName.value = doc.name;
		number.value = doc.name;
		saved.value = true;
	}
}
async function sendForApproval() {
	if (!validate()) return;
	const doc = await send.run();
	if (doc) {
		sentTo.value = doc.name;
		number.value = doc.name;
	}
}

const failure = computed<Failure | null>(
	() => send.failure.value ?? save.failure.value ?? getItems.failure.value ?? clientErrors.value,
);
watch(failure, (f) => {
	const pair = /exchange rate from ([A-Z]{3}) to ([A-Z]{3})/i.exec(f?.message ?? "");
	if (pair) rateFor.value = { from: pair[1]!.toUpperCase(), to: pair[2]!.toUpperCase() };
});
// The API's "No buying exchange rate from FJD to NGN on or before …" in plain words, pointing at the rate field.
const shownFailure = computed<Failure | null>(() => {
	const f = failure.value;
	const pair = /exchange rate from ([A-Z]{3}) to ([A-Z]{3})/i.exec(f?.message ?? "");
	if (!f || !pair) return f;
	const [from, to] = [pair[1]!.toUpperCase(), pair[2]!.toUpperCase()];
	return {
		...f,
		message: `This order is in ${from}, but there is no ${from} to ${to} exchange rate yet. Type how many ${to} one ${from} is worth in "Exchange rate" below, then send again. To skip this next time, add the rate in Currency exchange.`,
	};
});
const err = (field: string) =>
	failure.value?.fieldErrors.find((e) => e.field === field || e.field.endsWith(`.${field}`))?.message;
const state = computed(() => {
	if (prefill.state.value === "loading") return "loading" as const;
	if (!can("buying", "create")) return "denied" as const;
	if (sentTo.value) return "success" as const;
	if (failure.value && ["validation", "blocked", "error", "offline", "denied"].includes(failure.value.state))
		return failure.value.state;
	return "default" as const;
});
const title = computed(() => "Create a purchase order");
const chain = computed<ChainNode[]>(() => [
	quote.value
		? {
				job: "Supplier quote",
				number: quote.value,
				state: "done" as const,
				to: "/app/buying/supplier-quotes/compare",
			}
		: {
				job: "Purchase request",
				number: request.value || null,
				state: request.value ? ("done" as const) : ("next" as const),
				to: "/app/buying/ready-to-order",
			},
	{ job: "Purchase order", number: number.value, state: "current" },
	{ job: "Goods received", number: "Not created yet", state: "next" },
	{ job: "Supplier invoice", number: "Not created yet", state: "next" },
]);
const line = computed(() => statusLine("", undefined, new Date().toISOString()));
const approvalRoute = computed(() => [
	{
		label: "Approval",
		value: `A purchase manager approves ${formatMoney(totals.value.grandTotal.toString(), currency.value)}`,
	},
	...(isOn("sendToSupplier") ? [{ label: "Then", value: "Sent to supplier by e-mail and portal" }] : []),
]);
</script>

<template>
	<JobPage
		:title="title"
		:status-line="line"
		:chain="chain"
		:state="state"
		:failure="shownFailure"
		@retry="prefill.reload"
	>
		<template #status
			><MStatusChip :label="sentTo ? 'Pending approval' : 'Not sent yet'" tone="neutral"
		/></template>
		<template #actions>
			<MButton :loading="save.pending.value" @click="saveForLater">Save for later</MButton>
			<MButton variant="primary" :loading="send.pending.value" :disabled="!!sentTo" @click="sendForApproval"
				>Send for approval</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="sentTo"
				message="Sent for approval. A purchase manager will review it."
				:next="{ label: 'Open the order', to: `/app/buying/purchase-orders/${encodeURIComponent(sentTo)}` }"
			/>
			<NextStepBar v-else-if="saved" message="Saved. You can come back to it any time." />
		</template>

		<div v-if="!sentTo" class="flex flex-col gap-3 sm:flex-row sm:items-end" data-get-items>
			<MField v-slot="f" label="Get items from" class="sm:w-56">
				<MSelect v-model="source" :id="f.id" :options="SOURCES" placeholder="Choose a source" />
			</MField>
			<MField v-if="source" v-slot="f" :label="source" class="sm:w-72">
				<MSelect
					v-model="sourceDoc"
					:id="f.id"
					:options="sourceDocs"
					:placeholder="sourceDocs.length ? 'Choose one' : 'None submitted yet'"
				/>
			</MField>
			<MButton v-if="source" :disabled="!sourceDoc" :loading="getItems.pending.value" @click="getItems.run()"
				>Add its items</MButton
			>
		</div>
		<MCard title="Order">
			<div class="grid gap-4 md:grid-cols-2">
				<MField v-slot="f" label="Supplier" required :error="err('supplierId')">
					<MLinkField
						v-model="form.supplierId"
						doctype="Supplier"
						:pick="(o) => !o.disabled && o.enabled !== false"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField
					v-if="rateFor"
					v-slot="f"
					:label="`Exchange rate: 1 ${rateFor.from} = ? ${rateFor.to}`"
					required
					:error="err('conversionRate')"
				>
					<MInput v-model="rate" :id="f.id" kind="amount" :described-by="f.describedBy" />
					<RouterLink to="/app/finance/currency-exchange/new" class="text-caption text-brand hover:underline"
						>Or add it in Currency Exchange</RouterLink
					>
				</MField>
				<MField v-slot="f" label="Deliver by" required :error="err('scheduleDate')">
					<MDateInput
						v-model="form.scheduleDate"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Ship to" :error="err('setWarehouseId')">
					<MLinkField
						v-model="form.setWarehouseId"
						doctype="Warehouse"
						:pick="(o) => !o.isGroup && !o.disabled && o.enabled !== false"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Payment terms" :error="err('paymentTermsTemplateId')">
					<MLinkField
						v-model="form.paymentTermsTemplateId"
						doctype="Payment Terms Template"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
			<MMoreDetails label="More details">
				<p class="text-label text-muted">
					Currency {{ currency }}, price list, tax template and cost centre follow the supplier's defaults.
				</p>
			</MMoreDetails>
		</MCard>

		<MCard title="Lines">
			<p v-if="err('items')" class="text-label text-danger">{{ err("items") }}</p>
			<div
				v-for="(row, i) in form.items"
				:key="i"
				class="flex flex-wrap items-end gap-4 border-b border-line py-2"
			>
				<MField
					required
					v-slot="f"
					class="min-w-0 flex-1"
					label="Item"
					:error="err(`items.${i}.itemId`) ?? err('itemId')"
				>
					<MLinkField
						v-model="row.itemId"
						doctype="Item"
						:pick="(o) => !o.disabled && o.enabled !== false"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<div class="w-32">
					<MField required v-slot="f" label="Qty" :error="err('qty')">
						<MInput
							v-model="row.qty"
							kind="quantity"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</div>
				<div class="w-32">
					<MField v-slot="f" label="Rate (per unit)" :error="err('rate')">
						<MInput
							v-model="row.rate"
							kind="amount"
							:currency="currency"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</div>
				<p class="text-body text-ink">{{ formatMoney(lineAmount(i), currency) }}</p>
				<MButton variant="tertiary" @click="removeLine(i)">Remove</MButton>
			</div>
			<div class="flex flex-wrap items-center justify-between gap-4 pt-2">
				<MButton variant="tertiary" icon="plus" @click="addLine">Add a line</MButton>
				<p class="text-heading text-ink" data-testid="po-total">
					Net {{ formatMoney(totals.netTotal.toString(), currency) }} · Total
					{{ formatMoney(totals.grandTotal.toString(), currency) }}
				</p>
			</div>
		</MCard>
		<CustomFieldsCard :state="custom" :disabled="!!sentTo" />

		<template #side>
			<MCard v-if="isOn('supplierScore')" title="Supplier">
				<MKeyValue
					:items="[
						{ label: 'Score', value: 'A · 88 (on time 96%)' },
						{ label: 'Bank details', value: 'Verified' },
					]"
				/>
			</MCard>
			<MCard title="Approval route"><MKeyValue :items="approvalRoute" /></MCard>
		</template>
	</JobPage>
</template>
