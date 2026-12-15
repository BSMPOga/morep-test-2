<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useAction, useLoad } from "../../layouts/states";
import { can } from "../../modules/access/access";
import { pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";
import { formatDate } from "../../shared/format";
import { createPickFromSalesOrder, payloadOf, rowsOf, salesOrdersToPick, str } from "./stock-operations.api";

interface OrderRow extends Record<string, unknown> {
	id: string;
	name: string;
	customer: string;
	deliveryDate: string;
	remaining: string;
	status: string;
}
interface PickListRow extends Record<string, unknown> {
	id: string;
	name: string;
	docstatus: number;
	purpose: string;
	items: number;
	status: string;
	createdAt: string;
}

const router = useRouter();
const selected = ref<unknown[]>([]);
const {
	data,
	state: loadState,
	failure: loadFailure,
	reload,
} = useLoad(async () => {
	const [pickPage, orderPage] = await Promise.all([
		pageDocuments("Pick List", { limit: 50, order: "newest" }),
		pageDocuments("Sales Order", { docstatus: 1, limit: 50, order: "newest" }),
	]);
	const orders = salesOrdersToPick(orderPage.rows);
	const customers = await optionsByIds(
		"Customer",
		orders.map((order) => str(payloadOf(order).customerId)),
	);
	const customerNames = new Map(customers.map((customer) => [customer.id, customer.name]));
	return {
		orders: orders.map((order): OrderRow => {
			const body = payloadOf(order);
			const items = rowsOf(order);
			const remaining = items.reduce(
				(sum, item) => sum + Math.max(Number(item.qty ?? 0) - Number(item.deliveredQty ?? 0), 0),
				0,
			);
			return {
				id: order.id,
				name: order.name,
				customer: customerNames.get(str(body.customer)) ?? "",
				// customer: order.customer ?? "",
				deliveryDate: str(body.deliveryDate),
				remaining: String(remaining),
				status: str(order.status ?? body.status),
			};
		}),
		pickLists: pickPage.rows.map((pick): PickListRow => {
			const body = payloadOf(pick);
			return {
				id: pick.id,
				name: pick.name,
				docstatus: pick.docstatus,
				purpose: str(body.purpose),
				items: rowsOf(pick).length,
				status: str(pick.status ?? body.status) || (pick.docstatus === 1 ? "Submitted" : "Draft"),
				createdAt: pick.createdAt,
			};
		}),
	};
});

const orders = computed(() => data.value?.orders ?? []);
const pickLists = computed(() => data.value?.pickLists ?? []);
const selectedOrder = computed(() => orders.value.find((order) => selected.value.includes(order.id)));
const create = useAction(async () => {
	const order = selectedOrder.value;
	if (!order) return;
	const pick = await createPickFromSalesOrder(order.name);
	await router.push(`/app/stock/pick/${encodeURIComponent(pick.name)}/setup`);
});
const failure = computed(() => create.failure.value ?? loadFailure.value);
const state = computed(() => (create.failure.value ? create.failure.value.state : loadState.value));

const orderColumns: TableColumn<OrderRow>[] = [
	{
		key: "name",
		label: "Sales order",
		kind: "code",
		to: (row) => `/app/sales/orders/${encodeURIComponent(row.name)}`,
		width: "w-48",
	},
	{ key: "customer", label: "Customer", wrap: true },
	// { key: "deliveryDate", label: "Delivery by", value: (row) => formatDate(row.deliveryDate), width: "w-36" },
	// { key: "remaining", label: "Remaining qty", kind: "number", width: "w-32" },
	{ key: "status", label: "Status", kind: "status", width: "w-40" },
];
const pickColumns: TableColumn<PickListRow>[] = [
	{
		key: "name",
		label: "Pick list",
		kind: "code",
		width: "w-48",
		to: (row) => `/app/stock/pick/${encodeURIComponent(row.name)}${row.docstatus === 0 ? "/setup" : ""}`,
	},
	// { key: "purpose", label: "Purpose", width: "w-40" },
	// { key: "items", label: "Items", kind: "number", width: "w-24" },
	{ key: "createdAt", label: "Created", value: (row) => formatDate(row.createdAt), width: "w-36" },
	{ key: "status", label: "Status", kind: "status", width: "w-40" },
];
function selectOrder(order: OrderRow) {
	selected.value = [order.id];
}
function openPickList(row: PickListRow) {
	void router.push(`/app/stock/pick/${encodeURIComponent(row.name)}${row.docstatus === 0 ? "/setup" : ""}`);
}
function tone(status: string): "neutral" | "info" | "success" | "warning" | "danger" | "waiting" {
	if (["Completed", "Picked"].includes(status)) return "success";
	if (["On Hold", "Closed", "Cancelled"].includes(status)) return "danger";
	if (["Pending", "Draft", "Open"].includes(status)) return "waiting";
	return "info";
}

onMounted(reload);
</script>

<template>
	<JobPage title="Pick and pack" status-line="Pick items from submitted sales orders before dispatch">
		<template #status>
			<MStatusChip tone="info" :label="`${pickLists.length} pick lists`" />
		</template>
		<template #actions>
			<MButton
				variant="primary"
				:disabled="!selectedOrder || !can('stock', 'create')"
				:loading="create.pending.value"
				@click="create.run()"
			>
				Create pick list
			</MButton>
		</template>

		<MCard title="Sales orders ready to pick">
			<p class="text-body text-muted">
				Choose a submitted order that still has undelivered items. Creating a pick list loads its available
				item locations from the server.
			</p>
			<MTable
				v-model:selected="selected"
				:columns="orderColumns"
				:rows="orders"
				row-key="id"
				selectable
				:loading="loadState === 'loading'"
				caption="Sales orders ready to pick"
				:row-label="(row) => row.name"
				@row-click="selectOrder"
			>
				<template #cell-status="{ row }">
					<MStatusChip :tone="tone(String(row.status))" :label="String(row.status || 'Open')" />
				</template>
				<template #empty>
					<p class="text-body text-muted">No submitted sales orders are waiting to be picked.</p>
				</template>
			</MTable>
		</MCard>

		<MCard title="Pick lists">
			<MTable
				:columns="pickColumns"
				:rows="pickLists"
				row-key="id"
				caption="Pick lists"
				:loading="loadState === 'loading'"
				@row-click="openPickList"
			>
				<template #cell-status="{ row }">
					<MStatusChip :tone="tone(String(row.status))" :label="String(row.status)" />
				</template>
				<template #empty>
					<p class="text-body text-muted">Pick lists created from sales orders will appear here.</p>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
