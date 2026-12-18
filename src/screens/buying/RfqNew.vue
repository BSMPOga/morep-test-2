<script setup lang="ts">
import { reactive } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MLinkField,
	MMoreDetails,
	MStatusChip,
} from "../../components/morep";
import { buyingSchemas } from "../../shared";
import { createDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { useAction } from "../../layouts/states";

const router = useRouter();
interface SupplierLine {
	supplierId: string;
	email: string;
	sendEmail: boolean;
}
interface RfqItemLine {
	itemId: string;
	qty: string;
	uomId: string | null;
	warehouseId: string | null;
	scheduleDate: string | null;
	description: string;
}
const form = reactive({
	transactionDate: new Date().toISOString().slice(0, 10),
	scheduleDate: "",
	messageForSupplier: "",
	suppliers: [] as SupplierLine[],
	items: [] as RfqItemLine[],
});
const addSupplier = () => form.suppliers.push({ supplierId: "", email: "", sendEmail: true });
const addItem = () =>
	form.items.push({
		itemId: "",
		qty: "1",
		uomId: null,
		warehouseId: null,
		scheduleDate: null,
		description: "",
	});
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Request for Quotation");
const save = useAction(async () => {
	const parsed = buyingSchemas["Request for Quotation"].safeParse(form);
	if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the required fields.");
	const draft = await createDocument("Request for Quotation");
	await saveDraft("Request for Quotation", draft.name, { ...parsed.data, custom: custom.body() });
	return submitDocument("Request for Quotation", draft.name);
});
async function send() {
	const doc = await save.run();
	// The RFQ itself: when a supplier answers, "Create Supplier Quotation" there records their prices.
	if (doc) await router.push(`/app/buying/rfq/${encodeURIComponent(doc.name)}`);
}
</script>

<template>
	<JobPage title="Ask suppliers for prices" status-line="Not sent yet">
		<template #status><MStatusChip tone="neutral" label="Not sent yet" /></template>
		<template #actions>
			<MButton variant="primary" :loading="save.pending.value" @click="send">Send to suppliers</MButton>
		</template>
		<MCard title="Request">
			<div class="grid gap-4 md:grid-cols-2">
				<MField required v-slot="f" label="Date"
					><MDateInput v-model="form.transactionDate" :id="f.id"
				/></MField>
				<MField required v-slot="f" label="Required by"
					><MDateInput v-model="form.scheduleDate" :id="f.id"
				/></MField>
			</div>
			<MMoreDetails label="More details">
				<MField v-slot="f" label="Message for supplier"
					><MInput v-model="form.messageForSupplier" :id="f.id"
				/></MField>
			</MMoreDetails>
		</MCard>
		<MCard title="Suppliers">
			<div v-for="(supplier, index) in form.suppliers" :key="index" class="grid gap-4 md:grid-cols-2">
				<MField required v-slot="f" label="Supplier"
					><MLinkField
						v-model="supplier.supplierId"
						doctype="Supplier"
						:pick="(o) => !o.disabled && o.enabled !== false"
						:id="f.id"
				/></MField>
				<MField v-slot="f" label="Email"><MInput v-model="supplier.email" :id="f.id" /></MField>
			</div>
			<MButton variant="tertiary" @click="addSupplier">Add supplier</MButton>
		</MCard>
		<MCard title="Lines">
			<div v-for="(item, index) in form.items" :key="index" class="grid gap-4 md:grid-cols-2">
				<MField required v-slot="f" label="Item"
					><MLinkField
						v-model="item.itemId"
						doctype="Item"
						:pick="(o) => !o.disabled && o.enabled !== false"
						:id="f.id"
				/></MField>
				<MField required v-slot="f" label="Quantity"
					><MInput v-model="item.qty" kind="quantity" :id="f.id"
				/></MField>
			</div>
			<MButton variant="tertiary" @click="addItem">Add line</MButton>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
