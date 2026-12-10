<script setup lang="ts">
import { computed } from "vue";
import MCard from "../../components/morep/MCard.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import { company } from "../../shell/me";
import { formatMoney, formatNumber } from "../../shared/format";
import type { Subcontract } from "./manufacturing.api";

// "At the subcontractor": what was sent, the service and what is expected back (MFG.3.1, MFG.3.2).
const props = defineProps<{ order: Subcontract | null }>();
const items = computed(() => {
	const order = props.order;
	if (!order) return [];
	return [
		{
			label: "Sent",
			value:
				order.supplied
					.map((row) => `${formatNumber(row.supplied, 0)} of ${formatNumber(row.required, 0)} ${row.item}`)
					.join(", ") || "Nothing yet",
		},
		{ label: "Service", value: `${formatMoney(order.rate, company.value?.currency)} per ${order.item}` },
		{
			label: "Expected back",
			value: `${formatNumber(Math.max(order.qty - order.receivedQty, 0), 0)} ${order.item}`,
		},
	];
});
</script>

<template>
	<MCard title="At the subcontractor"><MKeyValue :items="items" /></MCard>
</template>
