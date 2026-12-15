<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { MButton, MCard, MPageHeader, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { readyToOrder, statusTone, type Row } from "./buying.api";

const router = useRouter();
const { data, state, failure, reload } = useLoad(readyToOrder, (rows) => rows.length === 0);
onMounted(reload);
const selected = ref<unknown[]>([]);
const rows = computed(() => data.value ?? []);
const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Request", kind: "code", width: "w-36" },
	{ key: "date", label: "Needed", value: (row) => formatDate(row.date as string), width: "w-36" },
	{ key: "status", label: "Status", kind: "status", width: "w-40" },
];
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
	<div class="mx-auto flex w-full max-w-content flex-col gap-4 p-4 md:p-8">
		<MPageHeader title="Ready to order" status-line="Submitted purchase requests waiting to become orders">
			<template #status>
				<MStatusChip tone="info" :label="`${rows.length} submitted requests`" />
			</template>
			<template #actions>
				<MButton variant="secondary" to="/app/buying/supplier-quotes/compare"
					>Ask suppliers for prices</MButton
				>
				<MButton variant="primary" :to="orderTo" :disabled="!first">Create purchase order</MButton>
			</template>
		</MPageHeader>
		<MCard title="Submitted requests">
			<MTable
				v-model:selected="selected"
				:columns="columns"
				:rows="rows"
				row-key="name"
				selectable
				caption="Submitted requests"
				:loading="state === 'loading'"
				@row-click="open"
			>
				<template #cell-status="{ row }">
					<MStatusChip :tone="statusTone(row.status as string)" :label="row.status as string" />
				</template>
				<template #empty>
					<p class="text-body text-muted">
						{{ failure?.message ?? "No submitted purchase requests are waiting to be ordered." }}
					</p>
				</template>
			</MTable>
		</MCard>
	</div>
</template>
