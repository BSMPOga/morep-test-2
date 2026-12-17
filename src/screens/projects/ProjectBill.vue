<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import Decimal from "decimal.js";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MField from "../../components/morep/MField.vue";
import MKeyValue from "../../components/morep/MKeyValue.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { formatMoney, formatNumber } from "../../shared/format";
import { can } from "../../modules/access/access";
import { company } from "../../shell/me";
import {
	billableTimesheets,
	draftTimesheets,
	getProject,
	invoiceTimesheets,
	type BillableLog,
} from "./projects.api";

// PRJ.1.3 Bill a project (Figma 26:1520): the project's submitted billable hours become a sales invoice per
// timesheet. A draft timesheet of the project blocks billing (PT-03): the API will not invoice unsubmitted hours.
const route = useRoute();
const id = computed(() => String(route.params.id));
const { data, state, failure, reload } = useLoad(async () => {
	const project = await getProject(id.value);
	const [logs, drafts] = await Promise.all([
		billableTimesheets(id.value, project.customerId),
		draftTimesheets(),
	]);
	// Draft timesheets with billable time on this project.
	const unsubmitted = drafts.filter((d) =>
		d.payload.timeLogs.some((l) => l.projectId === id.value && l.isBillable),
	);
	return { project, logs, unsubmitted };
});
watch(id, () => void reload(), { immediate: true });

const currency = computed(() => company.value?.currency ?? "CAD");
const total = computed(() =>
	(data.value?.logs ?? []).reduce((sum, log) => sum.plus(log.billingAmount), new Decimal(0)).toFixed(2),
);
const hours = computed(() =>
	(data.value?.logs ?? []).reduce((sum, log) => sum.plus(log.billingHours), new Decimal(0)).toString(),
);
const blockedMessage = computed(() => {
	const sheet = data.value?.unsubmitted[0];
	if (!sheet) return null;
	const who = sheet.person || "the person";
	const h = sheet.payload.timeLogs
		.filter((l) => l.projectId === id.value && l.isBillable)
		.reduce((sum, l) => sum.plus(l.hours), new Decimal(0));
	return `Timesheet ${sheet.row.name} is not submitted, so its ${formatNumber(h.toString(), 1)} billable hours cannot be invoiced. Fix: ask ${who} to submit the timesheet or remove those hours.`;
});

const itemId = ref("");
const invoice = useAction(async () => {
	const names = [...new Set(data.value!.logs.map((l) => l.timesheet))];
	return invoiceTimesheets(names, itemId.value, data.value!.project.customerId);
});
const made = ref<string[]>([]);
async function create() {
	const rows = await invoice.run();
	if (rows) {
		made.value = rows.map((r) => r.name);
		await reload();
	}
}

const screenState = computed(() => {
	if (invoice.failure.value) return invoice.failure.value.state;
	if (blockedMessage.value && !made.value.length) return "blocked";
	return state.value === "empty" ? "default" : state.value;
});
const screenFailure = computed(() =>
	invoice.failure.value
		? invoice.failure.value
		: blockedMessage.value
			? { state: "blocked" as const, message: blockedMessage.value, fieldErrors: [] }
			: failure.value,
);

const columns: TableColumn<BillableLog>[] = [
	{ key: "timesheet", label: "Timesheet", kind: "code", width: "w-48" },
	{ key: "billingHours", label: "Hours", kind: "number", value: (l) => formatNumber(l.billingHours, 1) },
	{
		key: "billingAmount",
		label: "Amount",
		kind: "number",
		value: (l) => formatMoney(l.billingAmount, currency.value),
	},
];
</script>

<template>
	<JobPage
		:title="data ? `Bill ${data.project.name}` : 'Bill a project'"
		:state="screenState"
		:failure="screenFailure"
		@retry="reload"
	>
		<template #actions>
			<MButton
				variant="primary"
				:disabled="
					!data?.logs.length ||
					!itemId ||
					!!blockedMessage ||
					invoice.pending.value ||
					!can('selling', 'create')
				"
				@click="create"
				>Create invoice</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="made.length"
				:message="`Created draft invoice ${made.join(', ')}.`"
				:next="{ label: 'Open the invoice', to: `/app/r/Sales Invoice/${encodeURIComponent(made[0]!)}` }"
			/>
		</template>

		<template v-if="data">
			<MCard title="Milestone">
				<MKeyValue
					:items="[
						{ label: 'Customer', value: data.project.customer ?? 'No customer on the project' },
						{
							label: 'Amount',
							value: `${formatMoney(total, currency)} for ${formatNumber(hours, 1)} h`,
						},
					]"
				/>
				<MField v-slot="f" label="Service item to invoice" required :error="invoice.fieldError('itemId')">
					<MLinkField
						v-model="itemId"
						doctype="Item"
						:pick="(o) => !o.disabled && o.enabled !== false && Boolean(o.selling)"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</MCard>
			<MCard title="Hours to bill">
				<MEmptyState
					v-if="!data.logs.length"
					title="Nothing to bill"
					reason="Submitted billable timesheets of this project appear here until they are invoiced."
				/>
				<MTable
					v-else
					:columns="columns"
					:rows="data.logs"
					row-key="timesheetLogId"
					caption="Billable hours"
				/>
			</MCard>
		</template>
	</JobPage>
</template>
