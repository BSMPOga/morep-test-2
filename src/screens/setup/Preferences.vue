<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard } from "../../components/morep";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { toFailure, type Failure } from "../../layouts/states";
import { EXCHANGE_RATE_SOURCES, SALES_ORDER_APPROVAL } from "../../shared";
import type { Field } from "../../modules/masters/definitions";
import AppMasterField from "../../pages/masters/AppMasterField.vue";

// The company's preferences: sales order approval, credit limits and where exchange rates come from. A manager of
// the module a preference governs may change it (System Manager may change all of them).
type Values = Record<string, unknown>;
const SECTIONS: { title: string; resource: "selling" | "accounts"; fields: Field[] }[] = [
	{
		title: "Sales order approval",
		resource: "selling",
		fields: [
			{
				key: "salesOrderApproval",
				label: "Sales orders need approval",
				type: "select",
				options: SALES_ORDER_APPROVAL,
				required: true,
			},
			{ key: "salesOrderApprovalAmount", label: "Approval needed above (base grand total)", type: "decimal" },
		],
	},
	{
		title: "Credit limits",
		resource: "selling",
		fields: [{ key: "enforceCreditLimit", label: "Enforce customer credit limits", type: "check" }],
	},
	{
		title: "Exchange rates",
		resource: "accounts",
		fields: [
			{
				key: "exchangeRateSource",
				label: "Exchange rates on foreign-currency documents",
				type: "select",
				options: EXCHANGE_RATE_SOURCES,
				required: true,
			},
		],
	},
];
const saved = ref<Values | null>(null);
const values = ref<Values>({});
const loading = ref(true);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const done = ref<string | null>(null);
const editable = (resource: "selling" | "accounts") => can(resource, "approve");
const changed = computed(() =>
	Object.fromEntries(
		SECTIONS.flatMap((section) => section.fields)
			.filter((field) => String(values.value[field.key] ?? "") !== String(saved.value?.[field.key] ?? ""))
			.map((field) => [field.key, values.value[field.key] === "" ? null : values.value[field.key]]),
	),
);
const dirty = computed(() => Object.keys(changed.value).length > 0);
const shown = (field: Field) =>
	field.key !== "salesOrderApprovalAmount" || values.value.salesOrderApproval === "Above Amount";
const asValues = (row: Values) =>
	Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value ?? ""]));

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		saved.value = await apiRequest<Values>("/preferences", { auth: true });
		values.value = asValues(saved.value);
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
async function save() {
	busy.value = true;
	failure.value = null;
	done.value = null;
	try {
		saved.value = await apiRequest<Values>("/preferences", {
			auth: true,
			method: "PUT",
			body: changed.value,
		});
		values.value = asValues(saved.value);
		done.value = "Saved.";
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		busy.value = false;
	}
}
onMounted(load);
</script>

<template>
	<JobPage
		title="Preferences"
		status-line="Company-wide rules for approvals, credit and exchange rates"
		:state="failure ? failure.state : loading ? 'loading' : 'default'"
		:failure="failure"
		@retry="load"
	>
		<template #actions>
			<MButton v-if="dirty" variant="primary" :loading="busy" @click="save">Save</MButton>
		</template>
		<MBanner v-if="done" type="success" :message="done" />
		<MCard v-for="section in SECTIONS" :key="section.title" :title="section.title">
			<div class="grid gap-4 md:grid-cols-2">
				<template v-for="field in section.fields" :key="field.key">
					<AppMasterField
						v-if="shown(field)"
						v-model="values[field.key]"
						:field="field"
						:disabled="!editable(section.resource)"
					/>
				</template>
			</div>
		</MCard>
	</JobPage>
</template>
