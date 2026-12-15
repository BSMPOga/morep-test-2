<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import { formatMoney, statusLine } from "../../shared/format";
import { toFailure, type Failure } from "../../layouts/states";
import LinesTable from "./LinesTable.vue";
import { loadDoc, nameOf, type SellingDoc } from "./selling.api";

// O2C.5.2 Credit issued: what the credit note did to the customer's balance on the original invoice.
const route = useRoute();
const name = computed(() => String(route.params.id));
const credit = ref<SellingDoc | null>(null);
const original = ref<SellingDoc | null>(null);
const originalName = ref("");
const customerName = ref("");
const loading = ref(true);
const failure = ref<Failure | null>(null);

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		credit.value = await loadDoc("Sales Invoice", name.value);
		const p = credit.value.payload;
		customerName.value = await nameOf("Customer", p.customerId);
		const against = p.returnAgainstId;
		if (against) {
			const { searchOptions } = await import("../../modules/masters/masters.api");
			const found = (await searchOptions("Sales Invoice", { ids: [against] }))[0];
			if (found) {
				originalName.value = found.name;
				original.value = await loadDoc("Sales Invoice", found.name);
			}
		}
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
onMounted(load);

const state = computed(() => (loading.value ? "loading" : (failure.value?.state ?? "default")));
const message = computed(() => {
	const p = credit.value?.payload;
	if (!p) return "";
	const credited = formatMoney(p.grandTotal.replace(/^-/, ""), p.currency);
	const owes = original.value ? formatMoney(original.value.payload.outstandingAmount, p.currency) : "";
	return `Credit ${credited} applied against ${originalName.value || "the invoice"}${
		owes ? `; ${customerName.value} now owes ${owes} on that invoice` : ""
	}.`;
});
</script>

<template>
	<JobPage
		:title="`Credit note ${name} issued`"
		:status-line="credit ? statusLine('Done', undefined, credit.updatedAt) : undefined"
		:state="state"
		:failure="failure"
		@retry="load"
	>
		<template #status><MStatusChip tone="success" label="Done" /></template>
		<template #actions
			><MButton variant="primary" to="/app/sales/returns/new">Back to returns</MButton></template
		>
		<MBanner type="success" :message="message" />
		<MCard v-if="credit" title="Credited">
			<LinesTable :lines="credit.payload.items" :currency="credit.payload.currency" />
		</MCard>
	</JobPage>
</template>
