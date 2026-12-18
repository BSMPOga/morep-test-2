<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MCheckbox from "../../components/morep/MCheckbox.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import { formatDate, formatNumber } from "../../shared/format";
import { optionsByIds } from "../../modules/masters/masters.api";
import { me } from "../../shell/me";
import {
	addLog,
	draftTimesheets,
	newDayTimesheet,
	submitTimesheet,
	type TimeLog,
	type TimesheetDoc,
} from "./projects.api";
import { localIso, nextStart } from "./projects.logic";

// PHONE.5.1 Log time from site (Figma 20:6352): today's time of the signed-in person, added log by log, submitted
// as one timesheet. The person's time is kept on a timesheet by user, so it needs no employee record.
const today = new Date();
const { data, state, failure, reload } = useLoad(async () => {
	const docs = await draftTimesheets();
	const mine = docs.filter((d) => d.payload.userId === me.value?.id && d.payload.timeLogs.length > 0);
	const logs = mine
		.flatMap((d) => d.payload.timeLogs)
		.filter((l) => new Date(l.fromTime).toDateString() === today.toDateString());
	const names = await optionsByIds("Project", logs.map((l) => l.projectId ?? "").filter(Boolean)).catch(
		() => [],
	);
	const tasks = await optionsByIds("Task", logs.map((l) => l.taskId ?? "").filter(Boolean)).catch(() => []);
	const activities = await optionsByIds(
		"Activity Type",
		logs.map((l) => l.activityTypeId),
	).catch(() => []);
	const label = new Map([...names, ...tasks, ...activities].map((o) => [o.id, o.name]));
	return { doc: mine[0] as TimesheetDoc | undefined, logs, label };
});
onMounted(() => void reload());

const hours = computed(() => (data.value?.logs ?? []).reduce((sum, l) => sum + Number(l.hours), 0));
const adding = ref(false);
const form = reactive({ activityTypeId: "", projectId: "", taskId: "", hours: "", isBillable: true });
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Timesheet");
watch(
	() => data.value?.doc?.payload,
	(payload) => custom.load(payload as Record<string, unknown> | undefined),
);
const add = useAction(async () => {
	const customBody = custom.body();
	const start = nextStart(today, data.value?.logs ?? []);
	const end = new Date(start.getTime() + Number(form.hours || 0) * 3_600_000);
	const log: Omit<TimeLog, "id" | "billingHours" | "hours"> = {
		activityTypeId: form.activityTypeId,
		fromTime: localIso(start),
		toTime: localIso(end),
		projectId: form.projectId || null,
		taskId: form.taskId || null,
		isBillable: form.isBillable,
	};
	const doc = data.value?.doc;
	return doc ? addLog(doc, log, customBody) : newDayTimesheet(me.value!.id, log, customBody);
});
async function onAdd() {
	if (await add.run()) {
		Object.assign(form, { activityTypeId: "", projectId: "", taskId: "", hours: "", isBillable: true });
		adding.value = false;
		await reload();
	}
}

const submitted = ref(false);
const submit = useAction(async () => submitTimesheet(data.value!.doc!.row.name));
async function onSubmit() {
	if (await submit.run()) {
		submitted.value = true;
		await reload();
	}
}
const screenState = computed(
	() =>
		add.failure.value?.state ??
		submit.failure.value?.state ??
		(state.value === "empty" ? "default" : state.value),
);
const screenFailure = computed(() => add.failure.value ?? submit.failure.value ?? failure.value);
const name = (id: string | null) => (id ? (data.value?.label.get(id) ?? "") : "");
</script>

<template>
	<JobPage
		:title="`Today, ${formatDate(today)}`"
		:state="screenState"
		:failure="screenFailure"
		:subtitle="`${formatNumber(hours, 1)} h logged`"
		@retry="reload"
	>
		<template #banner>
			<NextStepBar v-if="submitted" message="Day submitted. Your manager can now approve it." />
		</template>
		<template v-if="data">
			<MCard>
				<MEmptyState
					v-if="!data.logs.length"
					title="No time logged today"
					reason="Add what you worked on and for how long."
				/>
				<ul v-else class="flex flex-col gap-2">
					<li
						v-for="log in data.logs"
						:key="log.id"
						class="flex flex-col rounded-md border border-line p-2"
						data-testid="time-log"
					>
						<span class="flex items-center justify-between text-body text-ink">
							<span class="truncate">{{ name(log.taskId) || name(log.activityTypeId) }}</span>
							<span class="tabular text-heading">{{ formatNumber(log.hours, 1) }} h</span>
						</span>
						<span class="text-label text-muted"
							>{{ name(log.projectId) || "No project" }} · {{ formatNumber(log.hours, 1) }} h</span
						>
					</li>
				</ul>
				<MButton v-if="!adding" @click="adding = true">Add time</MButton>
				<form v-else class="flex flex-col gap-4" @submit.prevent="onAdd">
					<MField v-slot="f" label="Activity" required :error="add.fieldError('activityTypeId')">
						<MLinkField
							v-model="form.activityTypeId"
							doctype="Activity Type"
							:pick="(o) => !o.disabled && o.enabled !== false"
							:id="f.id"
							:invalid="f.invalid"
						/>
					</MField>
					<MField v-slot="f" label="Project" :error="add.fieldError('projectId')">
						<MLinkField v-model="form.projectId" doctype="Project" :id="f.id" :invalid="f.invalid" />
					</MField>
					<MField v-slot="f" label="Hours" required :error="add.fieldError('toTime')">
						<MInput v-model="form.hours" kind="quantity" unit="h" :id="f.id" :invalid="f.invalid" />
					</MField>
					<MCheckbox v-model="form.isBillable" label="Billable" />
					<div class="flex gap-2">
						<MButton variant="primary" type="submit" :disabled="add.pending.value">Save time</MButton>
						<MButton variant="tertiary" @click="adding = false">Cancel</MButton>
					</div>
				</form>
			</MCard>
		</template>
		<template #footer>
			<MButton
				variant="primary"
				class="w-full"
				:disabled="!data?.doc || !data.logs.length || submit.pending.value"
				@click="onSubmit"
				>Submit day ({{ formatNumber(hours, 1) }} h)</MButton
			>
		</template>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
