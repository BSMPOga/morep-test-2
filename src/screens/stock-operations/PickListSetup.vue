<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MButton,
	MCard,
	MCheckbox,
	MField,
	MInput,
	MLinkField,
	MLinesTable,
	MSelect,
	MStatusChip,
} from "../../components/morep";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { ApiError } from "../../api/client";
import { can } from "../../modules/access/access";
import { saveDraft } from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";
import { PICK_LIST_PURPOSES, stockOperationsSchemas } from "../../shared";
import { toFailure, useAction, useLoad } from "../../layouts/states";
import { loadPick, num, payloadOf, pickQuantityValue, rowsOf, str } from "./stock-operations.api";
import { stockBalance } from "../stock/stock.api";

const route = useRoute();
const router = useRouter();
const name = computed(() => String(route.params.id));
const parentWarehouseId = ref("");
const pickManually = ref(false);
let nextRowKey = 0;

interface PickItem extends Record<string, unknown> {
	rowKey: number;
	itemId: string;
	warehouseId: string;
	qty: string;
	uomId: string;
	batchId: string;
	serialNos: string;
	salesOrderItemId: string;
	pickedQty: string;
	deliveredQty: string;
	availableQty: string;
	loadingAvailable: boolean;
	availabilityError: string;
	itemError: string;
}
const newItem = (): PickItem => ({
	rowKey: ++nextRowKey,
	itemId: "",
	warehouseId: "",
	qty: "",
	uomId: "",
	batchId: "",
	serialNos: "",
	salesOrderItemId: "",
	pickedQty: "",
	deliveredQty: "",
	availableQty: "",
	loadingAvailable: false,
	availabilityError: "",
	itemError: "",
});
const items = ref<PickItem[]>([]);
const availabilityRequests = new Map<number, number>();

const {
	data,
	state: loadState,
	failure: loadFailure,
	reload,
} = useLoad(async () => {
	const view = await loadPick(name.value);
	const payload = payloadOf(view.doc);
	parentWarehouseId.value = str(payload.parentWarehouseId);
	pickManually.value = Boolean(payload.pickManually);
	return {
		...view,
		purpose: str(payload.purpose) || "Delivery",
		customerId: str(payload.customerId),
	};
});
watch(name, reload);
onMounted(reload);

const purpose = ref("Delivery");
watch(data, (view) => {
	if (!view) return;
	purpose.value = view.purpose;
	items.value = rowsOf(view.doc).map((row) => ({
		...newItem(),
		itemId: str(row.itemId),
		warehouseId: str(row.warehouseId),
		qty: pickQuantityValue(row),
		uomId: str(row.uomId),
		batchId: str(row.batchId),
		serialNos: str(row.serialNos),
		salesOrderItemId: str(row.salesOrderItemId),
		pickedQty: str(row.pickedQty),
		deliveredQty: str(row.deliveredQty),
	}));
	for (const item of items.value) void loadAvailable(item);
});

async function loadAvailable(item: PickItem) {
	const request = (availabilityRequests.get(item.rowKey) ?? 0) + 1;
	availabilityRequests.set(item.rowKey, request);
	const itemId = item.itemId;
	const warehouseId = item.warehouseId;
	item.availableQty = "";
	item.availabilityError = "";
	if (!itemId || !warehouseId) {
		item.loadingAvailable = false;
		return;
	}
	item.loadingAvailable = true;
	try {
		const balances = await stockBalance(warehouseId, itemId);
		if (
			availabilityRequests.get(item.rowKey) !== request ||
			item.itemId !== itemId ||
			item.warehouseId !== warehouseId
		)
			return;
		const available = balances[0]?.balanceQty ?? "0";
		item.availableQty = available;
		if (num(item.qty) === 0 && num(available) > 0) item.qty = available;
	} catch (cause) {
		if (
			availabilityRequests.get(item.rowKey) === request &&
			item.itemId === itemId &&
			item.warehouseId === warehouseId
		)
			item.availabilityError = toFailure(cause).message;
	} finally {
		if (availabilityRequests.get(item.rowKey) === request) item.loadingAvailable = false;
	}
}

async function chooseItem(item: PickItem, itemId: string) {
	item.itemId = itemId;
	item.batchId = "";
	item.uomId = "";
	item.availableQty = "";
	item.availabilityError = "";
	item.itemError = "";
	if (!itemId) {
		void loadAvailable(item);
		return;
	}
	try {
		const [option] = await optionsByIds("Item", [itemId]);
		if (item.itemId === itemId) item.uomId = option?.stockUomId ?? "";
	} catch (cause) {
		if (item.itemId === itemId) item.itemError = toFailure(cause).message;
	}
	await loadAvailable(item);
}

function chooseWarehouse(item: PickItem, warehouseId: string) {
	item.warehouseId = warehouseId;
	void loadAvailable(item);
}

const availabilityText = (item: PickItem) =>
	item.itemError || item.availabilityError || (item.loadingAvailable ? "Loading…" : item.availableQty);
const columns: LineColumn[] = [
	{ key: "itemId", label: "Item", width: "w-56" },
	{ key: "warehouseId", label: "Warehouse", width: "w-48" },
	{ key: "qty", label: "Qty", kind: "quantity", width: "w-24" },
	{ key: "uomId", label: "UOM", width: "w-32" },
	{ key: "batchId", label: "Batch", width: "w-36" },
	{ key: "serialNos", label: "Serial numbers", width: "w-40" },
	{
		key: "availableQty",
		label: "Available",
		kind: "readonly",
		width: "w-28",
		value: (item: PickItem) => availabilityText(item),
	},
	{
		key: "pickedQty",
		label: "Picked qty",
		kind: "readonly",
		width: "w-28",
	},
	{
		key: "deliveredQty",
		label: "Delivered qty",
		kind: "readonly",
		width: "w-28",
	},
];
const chain = computed<ChainNode[]>(() => [
	...(data.value?.salesOrder
		? [
				{
					job: "Sales order",
					number: data.value?.salesOrder ?? "",
					state: "done" as const,
					to: `/app/sales/orders/${encodeURIComponent(data.value?.salesOrder ?? "")}`,
				},
			]
		: []),
	{ job: "Pick list", number: name.value, state: "current" },
	{ job: "Picking", number: "Not started", state: "next" },
]);

const saveAndPick = useAction(async () => {
	const view = data.value;
	const doc = view?.doc;
	if (!view || !doc) return;
	const parsed = stockOperationsSchemas["Pick List"].safeParse({
		purpose: purpose.value,
		customerId: view.customerId || null,
		parentWarehouseId: parentWarehouseId.value || null,
		pickManually: pickManually.value,
		items: items.value.map((item) => ({
			itemId: item.itemId,
			qty: item.qty || pickQuantityValue(item),
			uomId: item.uomId || null,
			warehouseId: item.warehouseId || null,
			batchId: item.batchId || null,
			serialNos: item.serialNos || null,
			salesOrderItemId: item.salesOrderItemId || null,
			pickedQty: item.pickedQty || null,
		})),
	});
	if (!parsed.success) {
		throw new ApiError(
			422,
			"Check the item locations.",
			parsed.error.issues.map((issue) => ({
				field: issue.path.map(String).join("."),
				message: issue.message,
			})),
		);
	}
	await saveDraft("Pick List", doc.name, { ...parsed.data, custom: custom.body() });
	await router.push(`/app/stock/pick/${encodeURIComponent(doc.name)}`);
});
const canSave = computed(() => can("stock", "write") || can("stock", "create"));
const failure = computed(() => saveAndPick.failure.value ?? loadFailure.value);
const state = computed(() => (saveAndPick.failure.value ? saveAndPick.failure.value.state : loadState.value));
const savedPayload = computed(() => (data.value ? payloadOf(data.value.doc) : {}));
const lineErrors = computed(() =>
	Object.fromEntries(
		(saveAndPick.failure.value?.fieldErrors ?? []).map((error) => [error.field, error.message]),
	),
);
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Pick List");
watch(
	() => data.value?.doc?.payload,
	(payload) => custom.load(payload),
	{ immediate: true },
);
</script>

<template>
	<JobPage
		:title="`Pick list · ${name}`"
		:status-line="data ? `Draft · ${data.customer || 'No customer'}` : undefined"
		:chain="chain"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #status><MStatusChip v-if="data" tone="neutral" label="Draft" /></template>
		<template #actions>
			<MButton variant="secondary" to="/app/stock/pick">Back to pick and pack</MButton>
			<MButton
				variant="primary"
				:disabled="!canSave || !items.length"
				:loading="saveAndPick.pending.value"
				@click="saveAndPick.run()"
			>
				Save and start picking
			</MButton>
		</template>

		<MCard title="Pick list details">
			<div class="grid gap-4 md:grid-cols-2">
				<MField required v-slot="f" label="Purpose">
					<MSelect
						v-model="purpose"
						:id="f.id"
						:options="PICK_LIST_PURPOSES.map((value) => ({ value, label: value }))"
						:disabled="true"
					/>
				</MField>
				<MField v-slot="f" label="Customer">
					<MLinkField :model-value="data?.customerId ?? ''" doctype="Customer" :id="f.id" :disabled="true" />
				</MField>
				<MField v-slot="f" label="Warehouse">
					<MLinkField v-model="parentWarehouseId" doctype="Warehouse" :id="f.id" :disabled="!canSave" />
				</MField>
				<div class="flex items-center pt-6">
					<MCheckbox v-model="pickManually" label="Pick manually" :disabled="!canSave" />
				</div>
			</div>
		</MCard>

		<MCard title="Item locations">
			<MLinesTable
				v-model="items"
				:columns="columns"
				:new-line="newItem"
				:errors="lineErrors"
				add-label="Add row"
				caption="Item locations"
			>
				<template #cell-itemId="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Item</label>
					<MLinkField
						:model-value="line.itemId"
						doctype="Item"
						:id="id"
						:invalid="invalid"
						:described-by="describedBy"
						:pick="(option) => !option.disabled && option.isStockItem !== false"
						@update:model-value="(value) => void chooseItem(line, value)"
					/>
				</template>
				<template #cell-warehouseId="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Warehouse</label>
					<MLinkField
						:model-value="line.warehouseId"
						doctype="Warehouse"
						:pick="(o) => !o.isGroup && !o.disabled && o.enabled !== false"
						:id="id"
						:invalid="invalid"
						:described-by="describedBy"
						@update:model-value="(value) => chooseWarehouse(line, value)"
					/>
				</template>
				<template #cell-uomId="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Unit of measure</label>
					<MLinkField
						:model-value="line.uomId"
						doctype="UOM"
						:pick="(o) => !o.disabled && o.enabled !== false"
						:id="id"
						:invalid="invalid"
						:described-by="describedBy"
						@update:model-value="(value) => (line.uomId = value)"
					/>
				</template>
				<template #cell-batchId="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Batch</label>
					<MLinkField
						:model-value="line.batchId"
						doctype="Batch"
						:pick="(o) => o.itemId === line.itemId && !o.disabled"
						:id="id"
						:invalid="invalid"
						:described-by="describedBy"
						@update:model-value="(value) => (line.batchId = value)"
					/>
				</template>
			</MLinesTable>
		</MCard>

		<MCard title="Source order">
			<p class="text-body text-muted">
				Lines and stock locations are supplied by the sales-order mapping. Save this draft to begin counting
				picked quantities; submission and dispatch happen in the next step.
			</p>
			<p v-if="savedPayload.deliveryDate" class="text-label text-ink">
				Delivery by {{ savedPayload.deliveryDate }}
			</p>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
