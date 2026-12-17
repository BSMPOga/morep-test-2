<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MSelect, MStateView, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { DOCUMENT_PAGE_MAX, STOCK_ENTRY_PURPOSES } from "../../shared";
import { pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";

type Row = DocumentRow & Record<string, unknown>;

// Every stock movement (receipt, issue, transfer, manufacture, repack…), newest first, with its purpose up front.
const { data, state, failure, reload } = useLoad(
	async () =>
		(await pageDocuments("Stock Entry", { limit: DOCUMENT_PAGE_MAX, order: "newest" })).rows as Row[],
	(rows) => !rows.length,
);
const purpose = ref("");
const purposes = [
	{ value: "", label: "All purposes" },
	...STOCK_ENTRY_PURPOSES.map((value) => ({ value, label: value })),
];
const field = (row: DocumentRow, key: string) => (row.payload?.[key] as string | undefined) ?? null;
const rows = computed(() =>
	(data.value ?? []).filter((row) => !purpose.value || field(row, "purpose") === purpose.value),
);
const canMove = computed(() => can("stock", "create"));
onMounted(reload);
const router = useRouter();
const open = (row: Row) => router.push(`/app/stock/entries/${encodeURIComponent(row.name)}`);
const STATES = ["Draft", "Submitted", "Cancelled"] as const;
const TONES = ["neutral", "success", "danger"] as const;

const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Entry", kind: "code", width: "w-44" },
	{ key: "purpose", label: "Purpose", value: (row) => field(row, "purpose") ?? "—" },
	{ key: "postingDate", label: "Date", width: "w-36", value: (row) => formatDate(field(row, "postingDate")) },
	{
		key: "items",
		label: "Lines",
		kind: "number",
		width: "w-24",
		value: (row) => String((row.payload?.items as unknown[] | undefined)?.length ?? 0),
	},
	{ key: "docstatus", label: "Status", width: "w-32" },
];
</script>

<template>
	<JobPage
		title="Move stock"
		status-line="Every stock movement and its purpose"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #actions>
			<MButton v-if="canMove" variant="primary" to="/app/stock/move/new">Move stock</MButton>
		</template>

		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="No stock movements yet"
			empty-reason="Receipts, issues, transfers and manufacture entries will appear here."
		/>
		<MCard v-else-if="state !== 'error' || rows.length" title="Stock movements">
			<template #actions>
				<label for="move-purpose" class="sr-only">Purpose</label>
				<MSelect id="move-purpose" v-model="purpose" :options="purposes" class="w-56" />
			</template>
			<MTable :columns="columns" :rows="rows" row-key="id" caption="Stock movements" @row-click="open">
				<template #cell-purpose="{ row }">
					<span class="font-medium text-ink">{{ field(row, "purpose") ?? "—" }}</span>
				</template>
				<template #cell-docstatus="{ row }">
					<MStatusChip :tone="TONES[row.docstatus] ?? 'neutral'" :label="STATES[row.docstatus] ?? 'Draft'" />
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
