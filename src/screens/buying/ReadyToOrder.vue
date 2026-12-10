<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { readyToOrder, statusTone, type Row } from "./buying.api";

// P2P.2.1: approved purchase requests waiting to become orders. Choose one, then compare quotes or order.
const router = useRouter();
const { data, state, failure, reload } = useLoad(readyToOrder, (rows) => rows.length === 0);
onMounted(reload);
const selected = ref<unknown[]>([]);
const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Request", kind: "code" },
	{ key: "date", label: "Needed", value: (r) => formatDate(r.date as string) },
	{ key: "status", label: "Status", kind: "status" },
];
const rows = computed(() => data.value ?? []);
const first = computed(() => selected.value[0] as string | undefined);
const orderTo = computed(() => ({
	path: "/app/buying/purchase-orders/new",
	query: first.value ? { request: first.value } : {},
}));
function open(row: Row) {
	void router.push({ path: "/app/buying/purchase-orders/new", query: { request: row.name } });
}
</script>

<template>
	<ListPage
		v-model:selected="selected"
		title="Order what was approved"
		noun="requests"
		:columns="columns"
		:rows="rows"
		row-key="name"
		:state="state"
		:failure="failure"
		selectable
		empty-title="Nothing is waiting to be ordered"
		empty-reason="Approved purchase requests appear here."
		@row-click="open"
		@retry="reload"
	>
		<template #actions>
			<MButton to="/app/buying/supplier-quotes/compare">Compare supplier quotes</MButton>
			<MButton variant="primary" :to="orderTo" :disabled="!first">Create purchase order</MButton>
		</template>
		<template #cell-status="{ row }"
			><MStatusChip :tone="statusTone(row.status as string)" :label="row.status as string"
		/></template>
	</ListPage>
</template>
