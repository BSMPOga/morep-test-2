<script setup lang="ts">
import { ref, watch } from "vue";
import { ApiError } from "../../api/client";
import { MButton, MField, MSelect } from "../../components/morep";
import { getDocument, pageDocuments } from "../documents/documents.api";
import { useAction } from "../../layouts/states";

// "Get items from" (ERPNext): a submitted source document's lines are added to this draft, each linked back to the
// source row (as the API's own mapping does), so the order, receipt and invoice stay one chain. The supplier, date
// and warehouse fill in where still empty.
//   Purchase Order   ← Material Request, Supplier Quotation, Purchase Order (a copy, no link)
//   Purchase Receipt ← Purchase Order (what is still to receive)
//   Purchase Invoice ← Purchase Order, Purchase Receipt
type Row = Record<string, unknown>;
const props = defineProps<{ doctype: string; model: Record<string, unknown> }>();
const emit = defineEmits<{ update: [patch: Record<string, unknown>] }>();
const SOURCES_FOR: Record<string, string[]> = {
	"Purchase Order": ["Material Request", "Supplier Quotation", "Purchase Order"],
	"Purchase Receipt": ["Purchase Order"],
	"Purchase Invoice": ["Purchase Order", "Purchase Receipt"],
};
const SOURCES = (SOURCES_FOR[props.doctype] ?? []).map((value) => ({ value, label: value }));
// Each source row becomes a line linked to it; null skips the row (nothing left to receive).
function linked(source: string, { id, ...row }: Row): Row | null {
	switch (source) {
		case "Material Request":
			return { ...row, materialRequestItemId: id };
		case "Supplier Quotation":
			return { ...row, supplierQuotationItemId: id };
		case "Purchase Order": {
			if (props.doctype === "Purchase Order") return row;
			if (props.doctype === "Purchase Receipt") {
				const left = Number(row.qty ?? 0) - Number(row.receivedQty ?? 0);
				return left > 0 ? { ...row, qty: left, purchaseOrderItemId: id } : null;
			}
			return { ...row, purchaseOrderItemId: id };
		}
		case "Purchase Receipt":
			// The receipt row keeps its own order row link, so the invoice bills both.
			return { ...row, purchaseReceiptItemId: id };
		default:
			return row;
	}
}
// The field on this draft's line that names the source row.
const LINK_KEY: Record<string, string> = {
	"Material Request": "materialRequestItemId",
	"Supplier Quotation": "supplierQuotationItemId",
	"Purchase Order": "purchaseOrderItemId",
	"Purchase Receipt": "purchaseReceiptItemId",
};

const source = ref("");
const name = ref("");
const options = ref<{ value: string; label: string }[]>([]);
watch(source, async (doctype) => {
	name.value = "";
	options.value = [];
	if (!doctype) return;
	const page = await pageDocuments(doctype, { docstatus: 1, limit: 100 }).catch(() => ({ rows: [] }));
	// Only the chosen supplier's documents, once a supplier is set.
	const supplierId = props.model.supplierId;
	options.value = page.rows
		.filter((row) => !supplierId || !row.payload?.supplierId || row.payload.supplierId === supplierId)
		.map((row) => ({
			value: row.name,
			label: row.supplier ? `${row.name} · ${row.supplier}` : row.name,
		}));
});
const add = useAction(async () => {
	const from = source.value;
	const p = (await getDocument(from, name.value)).payload ?? {};
	const current = ((props.model.items as Row[]) ?? []).filter((row) => row.itemId);
	// A source row already on this draft is not added twice (a purchase order copied into an order has no link).
	const copy = props.doctype === "Purchase Order" && from === "Purchase Order";
	const key = LINK_KEY[from] ?? "";
	const taken = new Set(copy ? [] : current.map((row) => row[key]).filter(Boolean));
	const lines = ((p.items as Row[]) ?? [])
		.filter((row) => !taken.has(row.id))
		.map((row) => linked(from, row))
		.filter((row): row is Row => row !== null);
	if (!lines.length) throw new ApiError(400, `Nothing left to add from ${name.value}.`);
	const patch: Record<string, unknown> = { items: [...current, ...lines] };
	for (const key of ["supplierId", "scheduleDate", "setWarehouseId"])
		if (!props.model[key] && p[key]) patch[key] = p[key];
	emit("update", patch);
	name.value = "";
});
</script>

<template>
	<div class="flex flex-col gap-3 sm:flex-row sm:items-end" data-get-items>
		<MField v-slot="f" label="Get items from" class="sm:w-56">
			<MSelect v-model="source" :id="f.id" :options="SOURCES" placeholder="Choose a source" />
		</MField>
		<MField v-if="source" v-slot="f" :label="source" class="sm:w-72" :error="add.failure.value?.message">
			<MSelect
				v-model="name"
				:id="f.id"
				:options="options"
				:placeholder="options.length ? 'Choose one' : 'None submitted yet'"
			/>
		</MField>
		<MButton v-if="source" :disabled="!name" :loading="add.pending.value" @click="add.run()"
			>Add its items</MButton
		>
	</div>
</template>
