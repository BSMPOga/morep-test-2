<script setup lang="ts">
import { computed, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MCheckbox,
	MDateInput,
	MField,
	MInput,
	MKeyValue,
	MLinkField,
	MStatusChip,
	MTextarea,
} from "../../components/morep";
import { formatDate, formatDateTime, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { me } from "../../shell/me";
import { useAction, useLoad } from "../../layouts/states";
import { completeRepair, loadRepair, logRepair, type Repair } from "./assets.api";
import { isoToday } from "./assets";
import { isOn } from "../../shared/flags";

// FA.2.1 Log a repair: say which asset failed and what it needs; the asset shows "In repair" while the repair is in
// progress. Completing it submits the repair (parts leave stock, a capitalised repair adds to the asset's value).
const route = useRoute();
const router = useRouter();
const repairName = computed(() => String(route.query.repair ?? ""));

const form = ref({
	assetId: "",
	failureDate: isoToday(),
	description: "",
	capitalizeRepairCost: false,
	part: { itemId: "", warehouseId: "", qty: "1" },
});
const repair = useLoad(() => loadRepair(repairName.value));
const completed = ref(false);
watch(
	repairName,
	(name) => {
		completed.value = false;
		if (name) void repair.reload();
	},
	{ immediate: true },
);

// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Asset Repair");
const log = useAction(async () => {
	const f = form.value;
	const hasPart = f.part.itemId && f.part.warehouseId;
	const row = await logRepair({
		custom: custom.body(),
		assetId: f.assetId,
		failureDate: f.failureDate,
		description: f.description,
		capitalizeRepairCost: f.capitalizeRepairCost,
		stockItems: hasPart ? [{ ...f.part }] : [],
	});
	await router.replace({ query: { repair: row.name } });
});
const complete = useAction(async (r: Repair) => {
	await completeRepair(r, isoToday());
	completed.value = true;
	await repair.reload();
});

const current = computed(() => (repairName.value ? repair.data.value : null));
const failure = computed(() => complete.failure.value ?? log.failure.value ?? repair.failure.value);
const state = computed(() => {
	if (complete.failure.value) return complete.failure.value.state;
	if (log.failure.value) return log.failure.value.state;
	if (repairName.value && (repair.state.value === "loading" || repair.failure.value))
		return repair.state.value;
	return "default" as const;
});
const title = computed(() => (current.value ? `Repair ${current.value.assetName}` : "Log a repair"));
const line = computed(() => {
	const r = current.value;
	if (!r) return statusLine("Not sent yet", me.value?.name);
	return completed.value || r.docstatus === 1
		? statusLine("Done", me.value?.name)
		: `Started ${formatDateTime(r.createdAt)}${me.value?.name ? ` · ${me.value.name}` : ""}`;
});
const finished = computed(() => completed.value || current.value?.docstatus === 1);
const details = computed(() => {
	const r = current.value;
	if (!r) return [];
	const parts = r.parts.length
		? r.parts.map((p) => `${p.itemName || "Part"} × ${p.qty}, from stock`).join("; ")
		: "None";
	return [
		{ label: "What failed", value: r.description || "Not described" },
		{ label: "Failed on", value: formatDate(r.failureDate) },
		{ label: "Parts", value: parts },
		{
			label: "Capitalise?",
			value: r.capitalize ? "Yes: adds to the asset's value" : "No: maintenance expense",
		},
		...(isOn("repairLabour") ? [{ label: "Labour", value: "1.5 h" }] : []),
	];
});
</script>

<template>
	<JobPage
		:title="title"
		:status-line="line"
		:state="state"
		:failure="failure"
		@retry="repairName ? repair.reload() : log.run()"
	>
		<template #status>
			<MStatusChip v-if="finished" tone="success" label="Done" />
			<MStatusChip v-else-if="current" tone="info" label="In progress" />
			<MStatusChip v-else tone="neutral" label="Not sent yet" />
		</template>
		<template #actions>
			<MButton
				v-if="current && !finished"
				variant="primary"
				:disabled="complete.pending.value || !can('assets', 'submit')"
				@click="complete.run(current)"
				>Complete repair</MButton
			>
			<MButton v-else-if="finished" variant="primary" to="/app/assets">Back to assets</MButton>
			<MButton
				v-else
				variant="primary"
				:disabled="log.pending.value || !can('assets', 'create')"
				@click="log.run()"
				>Log repair</MButton
			>
		</template>
		<NextStepBar v-if="finished" message="Repair completed. The asset is back in use." />
		<MCard v-if="current" title="Repair"><MKeyValue :items="details" /></MCard>
		<MCard v-else title="Repair">
			<div class="grid max-w-xl gap-4">
				<MField v-slot="f" label="Asset" required :error="log.fieldError('assetId')">
					<MLinkField
						v-model="form.assetId"
						doctype="Asset"
						:pick="(o) => !o.disabled"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Failed on" required :error="log.fieldError('failureDate')">
					<MDateInput
						v-model="form.failureDate"
						:id="f.id"
						:max="isoToday()"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField required v-slot="f" label="What failed" :error="log.fieldError('description')">
					<MTextarea
						v-model="form.description"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Part from stock" :error="log.fieldError('itemId')">
					<MLinkField
						v-model="form.part.itemId"
						doctype="Item"
						:pick="(o) => o.isStockItem !== false && !o.disabled"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<div v-if="form.part.itemId" class="grid grid-cols-2 gap-4">
					<MField v-slot="f" label="Warehouse" :error="log.fieldError('warehouseId')">
						<MLinkField
							v-model="form.part.warehouseId"
							doctype="Warehouse"
							:pick="(o) => !o.isGroup && !o.disabled"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
					<MField v-slot="f" label="Quantity" :error="log.fieldError('qty')">
						<MInput
							v-model="form.part.qty"
							kind="quantity"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</div>
				<MCheckbox
					v-model="form.capitalizeRepairCost"
					label="Add the repair cost to the asset's value (capitalise)"
				/>
			</div>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
