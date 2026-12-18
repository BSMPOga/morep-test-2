<script setup lang="ts">
import { ref, watch } from "vue";
import { MButton, MField, MSelect } from "../../components/morep";
import { getDocument, pageDocuments } from "../documents/documents.api";
import { useAction } from "../../layouts/states";

// "Get items from" (ERPNext): a submitted material request, supplier quotation or purchase order's lines are added to
// this order; its supplier, date and warehouse fill in where still empty.
const props = defineProps<{ model: Record<string, unknown> }>();
const emit = defineEmits<{ update: [patch: Record<string, unknown>] }>();
const SOURCES = ["Material Request", "Supplier Quotation", "Purchase Order"].map((value) => ({
	value,
	label: value,
}));
const source = ref("");
const name = ref("");
const options = ref<{ value: string; label: string }[]>([]);
watch(source, async (doctype) => {
	name.value = "";
	options.value = [];
	if (!doctype) return;
	const page = await pageDocuments(doctype, { docstatus: 1, limit: 50 }).catch(() => ({ rows: [] }));
	options.value = page.rows.map((row) => ({
		value: row.name,
		label: row.supplier ? `${row.name} · ${row.supplier}` : row.name,
	}));
});
const add = useAction(async () => {
	const p = (await getDocument(source.value, name.value)).payload ?? {};
	const lines = ((p.items as Record<string, unknown>[]) ?? []).map(({ id, ...row }) => ({
		...row,
		...(source.value === "Material Request" ? { materialRequestItemId: id } : {}),
	}));
	const current = ((props.model.items as Record<string, unknown>[]) ?? []).filter((row) => row.itemId);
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
