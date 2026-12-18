<script setup lang="ts">
import { computed, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MLinesTable, { type LineColumn } from "../../components/morep/MLinesTable.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import { makeFrom, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { searchOptions } from "../../modules/masters/masters.api";
import { formatNumber } from "../../shared/format";
import { ApiError } from "../../api/client";
import { toFailure, useAction, type Failure } from "../../layouts/states";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { loadDoc, nameOf, namesOf, type SellingDoc } from "./selling.api";

// O2C.5.1 Take back goods and credit the customer. Pick the customer invoice, say how much of each line comes back,
// and accept: a credit note is made against that invoice, submitted, and reduces what the customer owes on it.
const route = useRoute();
const router = useRouter();
const invoiceId = ref("");
const invoice = ref<SellingDoc | null>(null);
const customerName = ref("");
const itemNames = ref<Record<string, string>>({});
const returned = ref<string[]>([]);
const loading = ref(false);
const loadFailure = ref<Failure | null>(null);

async function open(id: string) {
	loading.value = true;
	loadFailure.value = null;
	try {
		const found = (await searchOptions("Sales Invoice", { ids: [id] }))[0];
		if (!found) return;
		invoice.value = await loadDoc("Sales Invoice", found.name);
		customerName.value = await nameOf("Customer", invoice.value.payload.customerId);
		itemNames.value = await namesOf(
			"Item",
			invoice.value.payload.items.map((l) => l.itemId),
		);
		returned.value = invoice.value.payload.items.map(() => "");
	} catch (cause) {
		loadFailure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
watch(invoiceId, (id) => (id ? void open(id) : (invoice.value = null)));
const fromQuery = route.query.invoice;
if (typeof fromQuery === "string") {
	void searchOptions("Sales Invoice", { q: fromQuery, limit: 1 }).then((o) => {
		if (o[0]) invoiceId.value = o[0].id;
	});
}

type ReturnRow = { item: string; invoiced: string };
const rows = computed<ReturnRow[]>({
	get: () =>
		(invoice.value?.payload.items ?? []).map((l) => ({
			item: itemNames.value[l.itemId] ?? "",
			invoiced: formatNumber(l.qty, 0),
		})),
	set: () => {},
});
const columns: LineColumn[] = [
	{ key: "item", label: "Item" },
	{ key: "invoiced", label: "Invoiced", kind: "readonly", width: "w-32" },
	{ key: "returned", label: "Returned", kind: "quantity", width: "w-side" },
];

// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Sales Invoice");
const accept = useAction(async () => {
	const customBody = custom.body();
	const source = invoice.value;
	if (!source) return;
	const back = returned.value.map((q) => (q !== "" && Number(q) > 0 ? q : null));
	if (!back.some(Boolean)) throw new ApiError(400, "Say how many of at least one item come back.");
	const draft = await makeFrom("Sales Invoice", "Sales Invoice", source.name);
	const made = (await loadDoc("Sales Invoice", draft.name)).payload;
	const items = made.items.flatMap((line) => {
		const i = source.payload.items.findIndex((l) => l.id === line.returnAgainstItemId);
		const q = i < 0 ? null : back[i];
		return q
			? [
					{
						itemId: line.itemId,
						qty: `-${q}`,
						rate: line.rate,
						returnAgainstItemId: line.returnAgainstItemId,
					},
				]
			: [];
	});
	await saveDraft("Sales Invoice", draft.name, {
		custom: customBody,
		customerId: made.customerId,
		postingDate: new Date().toISOString().slice(0, 10),
		isReturn: true,
		returnAgainstId: invoiceId.value,
		items,
	});
	await submitDocument("Sales Invoice", draft.name);
	await router.push(`/app/sales/credits/${encodeURIComponent(draft.name)}`);
});

const failure = computed(() => loadFailure.value ?? accept.failure.value);
const state = computed(() => (loading.value ? "loading" : (failure.value?.state ?? "default")));
const chain = computed<ChainNode[]>(() => [
	{
		job: "Customer invoice",
		number: invoice.value?.name ?? "Not chosen yet",
		state: invoice.value ? "done" : "next",
	},
	{ job: "Return", number: "Not created yet", state: invoice.value ? "current" : "next" },
	{ job: "Credit note", number: "Not created yet", state: "next" },
]);
</script>

<template>
	<JobPage
		:title="customerName ? `Return from ${customerName}` : 'Take back goods and credit the customer'"
		:chain="chain"
		:state="state"
		:failure="failure"
		@retry="invoice && open(invoice.name)"
	>
		<template #status><MStatusChip label="Not sent yet" /></template>
		<template #actions>
			<MButton variant="primary" :disabled="!invoice" :loading="accept.pending.value" @click="accept.run()"
				>Accept return and credit</MButton
			>
		</template>
		<MCard title="Returned">
			<MField required v-slot="f" label="Customer invoice">
				<MLinkField
					v-model="invoiceId"
					doctype="Sales Invoice"
					:pick="(o) => o.docstatus === 1"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
				/>
			</MField>
			<MLinesTable
				v-if="invoice"
				v-model="rows"
				:columns="columns"
				fixed
				:numbered="false"
				caption="Returned items"
			>
				<template #cell-item="{ line }">
					<span class="block py-1">{{ line.item }}</span>
				</template>
				<template #cell-returned="{ index, id, line }">
					<label :for="id" class="sr-only">Returned {{ line.item }}</label>
					<MInput :id="id" v-model="returned[index]" kind="quantity" />
				</template>
			</MLinesTable>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
