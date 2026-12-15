<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { pageDocuments } from "../../modules/documents/documents.api";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { statusTone, type Row } from "./buying.api";

const router = useRouter();
const { data, state, failure, reload } = useLoad(
	async () => {
		const page = await pageDocuments("Request for Quotation", { limit: 50, order: "newest" });
		return page;
	},
	(value) => value.rows.length === 0,
);
onMounted(reload);
const rows = computed(() => (data.value?.rows as Row[]) ?? []);
const columns: TableColumn<Row>[] = [
	{ key: "name", label: "RFQ", kind: "code" },
	{ key: "date", label: "Date", value: (row) => formatDate(row.date as string) },
	{ key: "status", label: "Status", kind: "status" },
];
</script>

<template>
	<ListPage
		title="Ask suppliers for prices"
		noun="requests for quotation"
		:columns="columns"
		:rows="rows"
		:total="data?.total"
		row-key="name"
		:state="state"
		:failure="failure"
		empty-title="No requests for quotation yet"
		empty-reason="Ask suppliers for prices when submitted requests need comparison."
		@retry="reload"
		@row-click="(row) => router.push(`/app/buying/rfq/${encodeURIComponent(row.name)}`)"
	>
		<template #actions>
			<MButton variant="primary" to="/app/buying/rfq/new">Ask suppliers for prices</MButton>
		</template>
		<template #cell-status="{ row }">
			<MStatusChip :tone="statusTone(row.status as string)" :label="row.status as string" />
		</template>
	</ListPage>
</template>
