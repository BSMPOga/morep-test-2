<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MButton,
	MCard,
	MField,
	MIcon,
	MInput,
	MLinesTable,
	MMoreDetails,
	MStatusChip,
	MTextarea,
	showToast,
} from "../../components/morep";
import type { LineColumn } from "../../components/morep/MLinesTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { toFailure, useLoad, type Failure, type ScreenState } from "../../layouts/states";
import { flags } from "../../shared/flags";
import { formatNumber, statusLine } from "../../shared/format";
import { me } from "../../shell/me";
import { useShellMode } from "../../shell/breakpoint";
import { getDocument, makeFrom, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { checked, namesOf, payloadOf, rowsOf, type ItemRow } from "./stock.api";

// P2P.3.2 Receive goods against an order (desktop) and PHONE.1.2 Count each line (phone): one route, one
// component. The order's lines come from the purchase order; confirming makes the purchase receipt from it,
// with the counted quantities, and submits it. "Save for later" keeps the draft receipt (?receipt=name).
const route = useRoute();
const router = useRouter();
const orderName = computed(() => String(route.params.orderId));

type Line = {
	rowId: string;
	itemId: string;
	item: string;
	ordered: string;
	left: string;
	received: string;
	rejected: string;
	warehouse: string;
};
interface Loaded {
	supplier: string;
	lines: Line[];
	receipt: string | null;
	remarks: string;
}

async function load(): Promise<Loaded> {
	const order = await getDocument("Purchase Order", orderName.value);
	const receiptName = typeof route.query.receipt === "string" ? route.query.receipt : null;
	const receipt = receiptName ? await getDocument("Purchase Receipt", receiptName) : null;
	const rows = rowsOf(order);
	const [items, warehouses, suppliers] = await Promise.all([
		namesOf(
			"Item",
			rows.map((row) => row.itemId),
		),
		namesOf(
			"Warehouse",
			rows.map((row) => row.warehouseId),
		),
		namesOf("Supplier", [String(payloadOf(order).supplierId ?? "")]),
	]);
	const saved = new Map(rowsOf(receipt ?? order).map((row) => [String(row.purchaseOrderItemId ?? ""), row]));
	return {
		supplier: suppliers.get(String(payloadOf(order).supplierId)) ?? "",
		receipt: receipt?.name ?? null,
		remarks: String(receipt ? (payloadOf(receipt).remarks ?? "") : ""),
		lines: rows
			.map((row): Line => {
				const left = String(Number(row.qty) - Number(row.receivedQty ?? 0));
				return {
					rowId: String(row.id),
					itemId: row.itemId,
					item: items.get(row.itemId) ?? row.itemId,
					ordered: row.qty,
					left,
					received: receipt ? (saved.get(String(row.id))?.qty ?? "0") : left,
					rejected: "0",
					warehouse: warehouses.get(String(row.warehouseId)) ?? "",
				};
			})
			.filter((line) => Number(line.left) > 0),
	};
}

const { data, state, failure, reload } = useLoad(load, (value) => value.lines.length === 0);
const lines = ref<Line[]>([]);
const remarks = ref("");
const packingSlip = ref("");
const carrier = ref("");
watch(data, (value) => {
	if (!value) return;
	lines.value = value.lines.map((line) => ({ ...line }));
	remarks.value = value.remarks;
});
onMounted(reload);

const pending = ref(false);
const actionFailure = ref<Failure | null>(null);
const shown = computed<ScreenState>(() => {
	if (actionFailure.value) return actionFailure.value.state;
	if (state.value === "empty") return "blocked";
	return state.value;
});
const shownFailure = computed(
	() =>
		actionFailure.value ??
		(state.value === "empty"
			? {
					state: "blocked" as const,
					message: `Nothing is left to receive on ${orderName.value}.`,
					fieldErrors: [],
				}
			: failure.value),
);
const fieldError = (rowId: string) =>
	actionFailure.value?.fieldErrors.find((e) => e.field.includes(rowId))?.message;

const lineErrors = computed(() => {
	const out: Record<string, string> = {};
	lines.value.forEach((line, index) => {
		const message = fieldError(line.rowId);
		if (message) out[`lines.${index}.received`] = message;
	});
	return out;
});
const columns = computed<LineColumn[]>(() => [
	{ key: "item", label: "Item" },
	{ key: "ordered", label: "Ordered", kind: "quantity", width: "w-28" },
	{ key: "received", label: "Received", kind: "quantity", width: "w-32" },
	...(flags.receiveRejected
		? [{ key: "rejected", label: "Rejected", kind: "quantity", width: "w-28" } as LineColumn]
		: []),
	{ key: "warehouse", label: "Put away to", width: "w-56" },
]);

const receiptRemarks = computed(() =>
	[
		packingSlip.value && `Packing slip ${packingSlip.value}`,
		carrier.value && `Carrier ${carrier.value}`,
		remarks.value,
	]
		.filter(Boolean)
		.join(" · "),
);

// Make (or reopen) the draft receipt with the counted quantities.
async function persist(): Promise<string | undefined> {
	const customBody = custom.body();
	const counted = lines.value.filter((line) => Number(line.received) > 0);
	if (!counted.length) {
		actionFailure.value = {
			state: "validation",
			message: "Enter how many arrived on at least one line.",
			fieldErrors: [],
		};
		return undefined;
	}
	const draft = data.value?.receipt
		? await getDocument("Purchase Receipt", data.value.receipt)
		: await makeFrom("Purchase Receipt", "Purchase Order", orderName.value);
	const byOrderRow = new Map(counted.map((line) => [line.rowId, line.received]));
	const items = rowsOf(draft)
		.filter((row) => byOrderRow.has(String(row.purchaseOrderItemId)))
		.map((row): ItemRow => ({ ...row, qty: byOrderRow.get(String(row.purchaseOrderItemId))! }));
	const body = checked("Purchase Receipt", {
		...payloadOf(draft),
		items,
		remarks: receiptRemarks.value || null,
	});
	if (!body) {
		actionFailure.value = {
			state: "validation",
			message: "Check the quantities: use numbers, up to four decimal places.",
			fieldErrors: [],
		};
		return undefined;
	}
	await saveDraft("Purchase Receipt", draft.name, { ...body, custom: customBody });
	return draft.name;
}

async function run(submit: boolean) {
	pending.value = true;
	actionFailure.value = null;
	try {
		const name = await persist();
		if (!name) return;
		if (submit) {
			await submitDocument("Purchase Receipt", name);
			await router.push(`/app/stock/goods-received/${encodeURIComponent(name)}`);
		} else {
			showToast(`Saved ${name}. Open this order again to carry on.`);
			await router.replace({ query: { receipt: name } });
			await reload();
		}
	} catch (cause) {
		actionFailure.value = toFailure(cause);
	} finally {
		pending.value = false;
	}
}

const differing = computed(() => lines.value.filter((line) => line.received !== line.ordered));
const chain = computed<ChainNode[]>(() => [
	{ job: "Purchase order", number: orderName.value, state: "done" },
	{ job: "Goods received", number: data.value?.receipt ?? null, state: "current" },
	{ job: "Supplier invoice", number: null, state: "next" },
]);
const phone = useShellMode();
const title = computed(() =>
	phone.value === "phone" ? orderName.value : `Receive from ${data.value?.supplier || orderName.value}`,
);
const fmt = (value: string) => formatNumber(value, 0);
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Purchase Receipt");
</script>

<template>
	<JobPage
		:title="title"
		:state="shown"
		:failure="shownFailure"
		:chain="phone === 'phone' ? undefined : chain"
		:subtitle="phone === 'phone' ? data?.supplier : undefined"
		:status-line="
			phone === 'phone'
				? undefined
				: statusLine(data?.receipt ? 'Saved for later' : 'Not sent yet', me?.name, new Date())
		"
		@retry="reload"
	>
		<template #status
			><MStatusChip class="max-md:hidden" tone="neutral" :label="data?.receipt ? 'Draft' : 'Not sent yet'"
		/></template>
		<template #actions>
			<MButton v-if="flags.damagePhoto" icon="camera" disabled>Report damage</MButton>
			<MButton :disabled="pending" @click="run(false)">Save for later</MButton>
			<MButton variant="primary" class="max-md:hidden" :loading="pending" @click="run(true)"
				>Confirm receipt</MButton
			>
		</template>

		<MCard title="Count what arrived">
			<MLinesTable
				v-model="lines"
				:columns="columns"
				:errors="lineErrors"
				path="lines"
				fixed
				:numbered="false"
				caption="Count what arrived"
				class="max-md:hidden"
			>
				<template #cell-item="{ line }">
					<span class="block truncate py-1" :title="line.item">{{ line.item }}</span>
				</template>
				<template #cell-ordered="{ line }">
					<span class="tabular block py-1 text-right">{{ fmt(line.ordered) }}</span>
				</template>
				<template #cell-received="{ line, id, invalid, describedBy }">
					<label :for="id" class="sr-only">Received {{ line.item }}</label>
					<MInput
						v-model="line.received"
						kind="quantity"
						:id="id"
						:described-by="describedBy"
						:invalid="invalid"
					/>
				</template>
				<template #cell-rejected="{ line, id, invalid }">
					<label :for="id" class="sr-only">Rejected {{ line.item }}</label>
					<MInput v-model="line.rejected" kind="quantity" :id="id" :invalid="invalid" />
				</template>
				<template #cell-warehouse="{ line }">
					<span class="block truncate py-1">{{ line.warehouse }}</span>
				</template>
			</MLinesTable>

			<ul class="flex flex-col gap-2 md:hidden" data-lines>
				<li
					v-for="line in lines"
					:key="line.rowId"
					class="flex flex-col gap-2 rounded-md border border-line p-2"
				>
					<span class="text-body text-ink">{{ line.item }}</span>
					<span class="text-caption text-muted">Ordered {{ fmt(line.ordered) }} · {{ line.warehouse }}</span>
					<MField :label="`Received ${line.item}`" :error="fieldError(line.rowId)">
						<template #default="f">
							<MInput
								v-model="line.received"
								kind="quantity"
								:id="f.id"
								:described-by="f.describedBy"
								:invalid="f.invalid"
							/>
						</template>
					</MField>
				</li>
			</ul>
		</MCard>

		<MCard title="Delivery" class="max-md:hidden">
			<div class="grid gap-4 md:grid-cols-2">
				<MField label="Packing slip number">
					<template #default="f"
						><MInput v-model="packingSlip" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid"
					/></template>
				</MField>
				<MField label="Carrier">
					<template #default="f"
						><MInput v-model="carrier" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid"
					/></template>
				</MField>
			</div>
			<MMoreDetails>
				<MField label="Remarks">
					<template #default="f"
						><MTextarea v-model="remarks" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid"
					/></template>
				</MField>
			</MMoreDetails>
		</MCard>

		<template #side>
			<MCard title="Checks">
				<ul class="flex flex-col gap-2 text-body">
					<li v-if="!differing.length" class="flex items-start gap-2">
						<MIcon name="check" class="text-success" />Matches the order quantities
					</li>
					<li v-else class="flex items-start gap-2">
						<MIcon name="alert" />{{ differing.length }}
						{{ differing.length === 1 ? "line differs" : "lines differ" }} from the order
					</li>
				</ul>
			</MCard>
		</template>

		<template #footer>
			<div class="md:hidden">
				<MButton variant="primary" size="touch" block :loading="pending" @click="run(true)"
					>Confirm receipt</MButton
				>
			</div>
		</template>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
