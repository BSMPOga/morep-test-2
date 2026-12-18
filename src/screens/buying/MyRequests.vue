<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { can } from "../../modules/access/access";
import { myRequests, statusTone, type Row } from "./buying.api";

// PHONE.3.2: my requests and where each one is. Approver names and timeline are held back (CAP-05, CAP-09).
const { data, state, failure, reload } = useLoad(myRequests, (d) => d.rows.length === 0);
onMounted(reload);
const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Request", kind: "code" },
	{ key: "purpose", label: "Purpose" },
	{ key: "date", label: "Date", value: (r) => formatDate(r.date as string) },
	{ key: "status", label: "Status", kind: "status" },
];
const rows = computed(() => data.value?.rows ?? []);
const router = useRouter();
const open = (row: Row) => router.push(`/app/buying/request-details/${encodeURIComponent(String(row.name))}`);
</script>

<template>
	<ListPage
		title="My requests"
		noun="requests"
		:columns="columns"
		:rows="rows"
		:total="data?.total"
		row-key="name"
		:state="state"
		:failure="failure"
		empty-title="You have not asked for anything yet"
		empty-reason="Requests you send appear here with where they are."
		@retry="reload"
		@row-click="open"
	>
		<template #actions>
			<MButton v-if="can('stock', 'create')" variant="primary" to="/app/buying/requests/new">
				Ask for something
			</MButton>
		</template>
		<template #cell-status="{ row }"
			><MStatusChip :tone="statusTone(row.status as string)" :label="row.status as string"
		/></template>
	</ListPage>
</template>
