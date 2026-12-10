<script setup lang="ts">
import { computed, ref, watchEffect } from "vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { formatNumber } from "../../shared/format";
import { namesOf, type DocLine } from "./selling.api";

// The saved lines of a selling document, with item names and the amounts the API worked out.
const props = defineProps<{ lines: DocLine[]; currency: string; discount?: boolean }>();
const names = ref<Record<string, string>>({});
watchEffect(async () => {
	names.value = await namesOf(
		"Item",
		props.lines.map((l) => l.itemId),
	);
});
type Row = DocLine & Record<string, unknown>;
const rows = computed(() => props.lines as Row[]);
const columns = computed<TableColumn<Row>[]>(() => [
	{ key: "item", label: "Item", value: (r) => names.value[r.itemId] ?? "" },
	{ key: "qty", label: "Qty", kind: "number", value: (r) => formatNumber(r.qty, 0) },
	{ key: "rate", label: `Rate ${props.currency}`, kind: "number", value: (r) => formatNumber(r.rate ?? "0") },
	...(props.discount
		? [
				{
					key: "disc",
					label: "Disc.",
					kind: "number",
					value: (r: Row) => `${formatNumber(r.discountPercentage ?? "0", 0)}%`,
				} as TableColumn<Row>,
			]
		: []),
	{ key: "amount", label: `Amount ${props.currency}`, kind: "number", value: (r) => formatNumber(r.amount) },
]);
</script>

<template>
	<MTable :columns="columns" :rows="rows" caption="Lines" />
</template>
