<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MDialog from "../../components/morep/MDialog.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { amendDocument, cancelDocument } from "../../modules/documents/documents.api";
import { enabled } from "../../modules/buying/buying";
import { company } from "../../shell/me";
import { formatDate, formatMoney, formatNumber } from "../../shared/format";
import {
	createBom,
	loadBom,
	type BomDraft,
	type BomLine,
	type BomOperationLine,
	type BomView,
} from "./manufacturing.api";

// MFG.4.1 Define how a product is made. Without ?bom= it is the form that makes a BOM (finished item, materials,
// operations) and submits it; with ?bom=<name> it shows that BOM, and "Correct (new version)" cancels it and opens
// a new draft to change.
const route = useRoute();
const router = useRouter();
const name = computed(() => (typeof route.query.bom === "string" ? route.query.bom : ""));
const currency = computed(() => company.value?.currency);

const { data, state, failure, reload } = useLoad<BomView | null>(
	async () => (name.value ? await loadBom(name.value) : null),
	(bom) => bom === null && Boolean(name.value),
);
onMounted(reload);

// ---- form ----------------------------------------------------------------------------------------------------
const draft = reactive<BomDraft>({
	itemId: "",
	quantity: "1",
	materials: [{ itemId: "", qty: "1" }],
	operations: [],
});
const addMaterial = () => draft.materials.push({ itemId: "", qty: "1" });
const addOperation = () => draft.operations.push({ operationId: "", workstationId: "", timeInMins: "" });
const save = useAction(async () => {
	const made = await createBom({
		...draft,
		materials: draft.materials.filter((row) => row.itemId),
		operations: draft.operations.filter((row) => row.operationId),
	});
	await router.replace({ query: { bom: made.name, made: "1" } });
	await reload();
});
// The server reports row problems as "materials.0.itemId" style fields; show them against the section.
const rowError = (section: string) =>
	save.failure.value?.fieldErrors.find((e) => e.field.startsWith(`${section}.`))?.message;

// ---- view ----------------------------------------------------------------------------------------------------
const correcting = ref(false);
const correct = useAction(async () => {
	await cancelDocument("BOM", name.value);
	const next = await amendDocument("BOM", name.value);
	correcting.value = false;
	await router.push(`/app/r/BOM/${encodeURIComponent(next.name)}`);
});
const made = computed(() => route.query.made === "1");
const active = computed(() => data.value && data.value.doc.docstatus === 1);
const materialColumns: TableColumn<BomLine>[] = [
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Qty per unit", kind: "number", width: "w-40", value: (r) => formatNumber(r.qty, 2) },
	{
		key: "cost",
		label: "Cost",
		kind: "number",
		width: "w-40",
		value: (r) => formatNumber(r.cost, 2),
	},
];
const operationColumns: TableColumn<BomOperationLine>[] = [
	{ key: "operation", label: "Operation" },
	{ key: "station", label: "Station", width: "w-56" },
	{
		key: "minutes",
		label: "Minutes",
		kind: "number",
		width: "w-32",
		value: (r) => formatNumber(r.minutes, 0),
	},
	{ key: "cost", label: "Cost", kind: "number", width: "w-40", value: (r) => formatNumber(r.cost, 2) },
];
const screenState = computed(() => {
	if (name.value) return state.value === "empty" ? "default" : state.value;
	return save.failure.value?.state ?? "default";
});
</script>

<template>
	<JobPage
		:title="data ? `BOM for ${data.item}` : name ? 'Bill of materials' : 'Define how a product is made'"
		:status-line="
			data
				? `${data.name} · cost ${formatMoney(data.totalCost, currency)} per ${data.item} (updated ${formatDate(data.updated)})`
				: undefined
		"
		:state="screenState"
		:failure="correct.failure.value ?? save.failure.value ?? failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip
				v-if="data"
				tone="success"
				:label="data.status === 'Default' ? 'Default, active' : data.status"
			/>
		</template>
		<template #actions>
			<MButton
				v-if="data && active"
				variant="primary"
				:disabled="!can('manufacturing', 'cancel')"
				@click="correcting = true"
				>Correct (new version)</MButton
			>
			<MButton
				v-else-if="!name"
				variant="primary"
				:disabled="!can('manufacturing', 'submit')"
				:loading="save.pending.value"
				@click="save.run()"
				>Save and activate BOM</MButton
			>
		</template>

		<NextStepBar
			v-if="made && data"
			:message="`${data.name} is active. Work orders for ${data.item} use it from now on.`"
			:next="{ label: 'Plan what to make', to: '/app/production/plan' }"
		/>

		<template v-if="name && data">
			<MCard title="Materials"
				><MTable :columns="materialColumns" :rows="data.materials" row-key="item" caption="Materials"
			/></MCard>
			<MCard title="Operations"
				><MTable :columns="operationColumns" :rows="data.operations" row-key="operation" caption="Operations"
			/></MCard>
		</template>

		<template v-else-if="!name">
			<MCard title="Product">
				<div class="flex flex-wrap gap-4">
					<div class="w-side">
						<MField v-slot="f" label="Item made" required :error="save.fieldError('itemId')">
							<MLinkField
								:id="f.id"
								v-model="draft.itemId"
								doctype="Item"
								:pick="enabled"
								:described-by="f.describedBy"
								:invalid="f.invalid"
							/>
						</MField>
					</div>
					<div class="w-48">
						<MField v-slot="f" label="Quantity made" required :error="save.fieldError('quantity')">
							<MInput
								:id="f.id"
								v-model="draft.quantity"
								kind="quantity"
								:described-by="f.describedBy"
								:invalid="f.invalid"
							/>
						</MField>
					</div>
				</div>
			</MCard>
			<MCard title="Materials">
				<p v-if="rowError('items')" class="mb-2 text-body text-danger" role="alert">
					{{ rowError("items") }}
				</p>
				<div v-for="(row, index) in draft.materials" :key="index" class="mb-2 flex flex-wrap items-end gap-4">
					<div class="w-side">
						<MField v-slot="f" :label="`Material ${index + 1}`">
							<MLinkField :id="f.id" v-model="row.itemId" doctype="Item" :pick="enabled" />
						</MField>
					</div>
					<div class="w-48">
						<MField v-slot="f" label="Qty per unit">
							<MInput :id="f.id" v-model="row.qty" kind="quantity" />
						</MField>
					</div>
					<MButton
						variant="tertiary"
						:disabled="draft.materials.length === 1"
						@click="draft.materials.splice(index, 1)"
						>Remove</MButton
					>
				</div>
				<div><MButton icon="plus" @click="addMaterial">Add material</MButton></div>
			</MCard>
			<MCard title="Operations">
				<p v-if="rowError('operations')" class="mb-2 text-body text-danger" role="alert">
					{{ rowError("operations") }}
				</p>
				<div
					v-for="(row, index) in draft.operations"
					:key="index"
					class="mb-2 flex flex-wrap items-end gap-4"
				>
					<div class="w-side">
						<MField v-slot="f" :label="`Operation ${index + 1}`">
							<MLinkField :id="f.id" v-model="row.operationId" doctype="Operation" />
						</MField>
					</div>
					<div class="w-side">
						<MField v-slot="f" label="Station">
							<MLinkField :id="f.id" v-model="row.workstationId" doctype="Workstation" />
						</MField>
					</div>
					<div class="w-48">
						<MField v-slot="f" label="Minutes">
							<MInput :id="f.id" v-model="row.timeInMins" kind="quantity" />
						</MField>
					</div>
					<MButton variant="tertiary" @click="draft.operations.splice(index, 1)">Remove</MButton>
				</div>
				<div><MButton icon="plus" @click="addOperation">Add operation</MButton></div>
			</MCard>
		</template>

		<MDialog
			v-model:open="correcting"
			title="Correct this BOM?"
			description="This version is cancelled and a new draft is made for you to change. Work orders and other BOMs that use it block the cancel."
		>
			<template #actions>
				<MButton @click="correcting = false">Keep this version</MButton>
				<MButton variant="destructive" :loading="correct.pending.value" @click="correct.run()"
					>Cancel and make a new version</MButton
				>
			</template>
		</MDialog>
	</JobPage>
</template>
