<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MKeyValue, MStatusChip } from "../../components/morep";
import { formatDate, formatTime } from "../../shared/format";
import { can } from "../../modules/access/access";
import { useAction, useLoad } from "../../layouts/states";
import { completeRepair, lastService, loadRepair, type Repair } from "./assets.api";
import { isoToday, openFor } from "./assets";

// PHONE.7.2 Fix and close a stop: a machine stopped (a pending repair); the person who fixes it sees what failed and
// the parts, and closes it with "Back in use", which completes and submits the repair.
const route = useRoute();
const name = computed(() => String(route.params.id));
const serviced = ref<string | null>(null);
const stop = useLoad(async () => {
	const repair = await loadRepair(name.value);
	serviced.value = await lastService(repair.assetName).catch(() => null);
	return repair;
});
onMounted(() => void stop.reload());

const closed = ref(false);
const close = useAction(async (r: Repair) => {
	await completeRepair(r, isoToday());
	closed.value = true;
	await stop.reload();
});

const repair = computed(() => stop.data.value);
const finished = computed(() => closed.value || repair.value?.docstatus === 1);
const failure = computed(() => close.failure.value ?? stop.failure.value);
const state = computed(() => close.failure.value?.state ?? stop.state.value);
const title = computed(() => (repair.value ? `Fix ${repair.value.assetName}` : "Fix a stop"));
const line = computed(() =>
	repair.value
		? `Reported ${formatTime(repair.value.createdAt)} · ${formatDate(repair.value.failureDate)}`
		: "",
);
const items = computed(() => {
	const r = repair.value;
	if (!r) return [];
	return [
		{ label: "Asset", value: r.assetName },
		{ label: "What failed", value: r.description || "Not described" },
		{ label: "Last service", value: serviced.value ? formatDate(serviced.value) : "Not serviced yet" },
		{
			label: "Parts",
			value: r.parts.length ? r.parts.map((p) => `${p.itemName} × ${p.qty}`).join(", ") : "None needed",
		},
	];
});
</script>

<template>
	<JobPage :title="title" :status-line="line" :state="state" :failure="failure" @retry="stop.reload()">
		<template #status>
			<MStatusChip v-if="finished" tone="success" label="Back in use" />
			<MStatusChip v-else-if="repair" tone="warning" :label="openFor(repair.createdAt)" />
		</template>
		<template #actions>
			<MButton v-if="finished" variant="primary" class="hidden md:inline-flex" to="/app/assets"
				>Back to assets</MButton
			>
			<MButton
				v-else-if="repair"
				variant="primary"
				class="hidden md:inline-flex"
				:disabled="close.pending.value || !can('assets', 'submit')"
				@click="close.run(repair)"
				>Back in use</MButton
			>
		</template>
		<NextStepBar v-if="finished" message="Stop closed. The asset is back in use." />
		<MCard v-if="repair"><MKeyValue :items="items" /></MCard>
		<template #footer>
			<!-- Phone: the one Primary sits at the bottom, in thumb reach (the same button as the header's). -->
			<div v-if="repair" class="md:hidden" data-phone-primary>
				<MButton v-if="finished" variant="primary" class="w-full" to="/app/assets">Back to assets</MButton>
				<MButton
					v-else
					variant="primary"
					class="w-full"
					:disabled="close.pending.value || !can('assets', 'submit')"
					@click="close.run(repair)"
					>Back in use</MButton
				>
			</div>
		</template>
	</JobPage>
</template>
