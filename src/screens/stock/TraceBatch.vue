<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MField, MLinkField, MStateView, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { formatDate, formatNumber } from "../../shared/format";
import { optionsByIds } from "../../modules/masters/masters.api";
import { stockLedger } from "./stock.api";

// INV.4.1 Trace a batch: every movement of one batch, oldest first, with what is left after each.
const route = useRoute();
const router = useRouter();
const picked = ref("");
const batch = computed(() => (typeof route.query.batch === "string" ? route.query.batch : ""));

watch(picked, async (id) => {
	if (!id) return;
	const [option] = await optionsByIds("Batch", [id]);
	if (option) await router.replace({ query: { batch: option.name, item: option.itemId } });
});

type Row = {
	id: string;
	date: string;
	document: string;
	doctype: string;
	where: string;
	qty: string;
	left: string;
};
const { data, state, failure, reload } = useLoad(
	async () => {
		const itemId = String(route.query.item ?? "");
		const ledger = (await stockLedger(itemId)).filter((entry) => entry.batch === batch.value);
		let left = 0;
		return ledger.map((entry): Row => {
			left += Number(entry.actualQty);
			const qty = Number(entry.actualQty);
			return {
				id: entry.id,
				date: formatDate(entry.postingDate),
				document: entry.voucherNo,
				doctype: entry.voucherType,
				where: `${qty >= 0 ? "Into" : "Out of"} ${entry.warehouse}`,
				qty: `${qty > 0 ? "+" : ""}${formatNumber(entry.actualQty, 0)}`,
				left: formatNumber(String(left), 0),
			};
		});
	},
	(rows) => rows.length === 0,
);
watch(
	() => route.query.batch,
	() => (batch.value ? reload() : undefined),
	{ immediate: true },
);

const columns: TableColumn<Row>[] = [
	{ key: "date", label: "Date", width: "w-40" },
	{
		key: "document",
		label: "Document",
		kind: "code",
		width: "w-64",
		to: (row) => `/app/r/${encodeURIComponent(row.doctype)}/${encodeURIComponent(row.document)}`,
	},
	{ key: "where", label: "Where / who" },
	{ key: "qty", label: "Qty", kind: "number", width: "w-32" },
	{ key: "left", label: "Left", kind: "number", width: "w-32" },
];

function exportTrace() {
	const lines = [
		["Date", "Document", "Where", "Qty", "Left"],
		...(data.value ?? []).map((r) => [r.date, r.document, r.where, r.qty, r.left]),
	];
	const csv = lines.map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
	const link = document.createElement("a");
	link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
	link.download = `trace-${batch.value}.csv`;
	link.click();
	URL.revokeObjectURL(link.href);
}
const received = computed(() => data.value?.find((row) => Number(row.qty.replace(/[+,]/g, "")) > 0));
</script>

<template>
	<JobPage
		:title="batch ? `Trace batch ${batch}` : 'Trace a batch or serial'"
		:state="batch ? state : 'default'"
		:failure="failure"
		:subtitle="received ? `Received ${received.date} on ${received.document}` : undefined"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="received" tone="info" :label="`${received.qty.replace('+', '')} received`" />
		</template>
		<template #actions>
			<MButton variant="primary" :disabled="!data?.length" @click="exportTrace">Export trace</MButton>
		</template>
		<MCard v-if="!batch" title="Which batch?">
			<MField label="Batch">
				<template #default="f">
					<MLinkField
						v-model="picked"
						doctype="Batch"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						placeholder="Search a batch number"
					/>
				</template>
			</MField>
		</MCard>
		<MStateView
			v-else-if="state === 'empty'"
			state="empty"
			empty-title="No movements for this batch"
			empty-reason="The batch has not been received or issued yet."
		/>
		<MCard v-else title="Where it went">
			<MTable
				caption="Batch movements"
				:columns="columns"
				:rows="data ?? []"
				:loading="state === 'loading'"
			/>
		</MCard>
	</JobPage>
</template>
