<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MBanner,
	MButton,
	MCard,
	MDateInput,
	MField,
	MKeyValue,
	MSelect,
	MStatusChip,
	MTextarea,
} from "../../components/morep";
import { formatDate, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { me } from "../../shell/me";
import { useAction, useLoad } from "../../layouts/states";
import { completeTask, openLogs, type OpenLog } from "./assets.api";
import { isoToday } from "./assets";

// MNT.1.2 Record a maintenance visit: complete a plan's task (date and what was done) and submit its log, opening
// the log first when the API has not. The API then moves the task's next due date on.
const route = useRoute();
const taskKey = ref(String(route.query.task ?? ""));
const completionDate = ref(isoToday());
const actions = ref("");
const status = ref<"Completed" | "Cancelled">("Completed");
const done = ref<{ log: OpenLog; doneAt: string; nextDue: string | null; next: OpenLog | null } | null>(null);

const logs = useLoad(openLogs);
onMounted(() => void logs.reload());
const current = computed(() => logs.data.value?.find((l) => l.key === taskKey.value) ?? null);
const choices = computed(() =>
	(logs.data.value ?? []).map((l) => ({
		value: l.key,
		label: `${l.assetName} · ${l.task} · due ${formatDate(l.due)}`,
	})),
);
const label = (l: OpenLog) => `${l.assetName} ${l.task}`.trim();

const save = useAction(async () => {
	const log = current.value!;
	const submitted = await completeTask(log, completionDate.value, actions.value, status.value);
	const after = await openLogs();
	const sameTask = after.filter((l) => l.key === log.key);
	done.value = {
		log: { ...log, name: submitted.name },
		doneAt: new Date().toISOString(),
		nextDue: sameTask[0]?.due ?? null,
		next: after.find((l) => l.key !== log.key) ?? null,
	};
});
const details = computed(() => {
	const l = current.value;
	if (!l) return [];
	return [
		{ label: "Asset", value: l.assetName || "Not named" },
		{ label: "Task", value: l.task },
		{ label: "Due", value: formatDate(l.due) },
		{ label: "Assigned to", value: l.who || "No one" },
	];
});
const failure = computed(() => save.failure.value ?? logs.failure.value);
const state = computed(() => {
	if (save.failure.value) return save.failure.value.state;
	if (logs.state.value === "loading" || logs.state.value === "denied" || logs.state.value === "error")
		return logs.state.value;
	return "default" as const;
});
const title = computed(() =>
	done.value
		? `${label(done.value.log)} done`
		: current.value
			? label(current.value)
			: "Record a maintenance visit",
);
const line = computed(() =>
	done.value
		? statusLine("Done", me.value?.name, done.value.doneAt)
		: statusLine("Not sent yet", me.value?.name),
);
</script>

<template>
	<JobPage :title="title" :status-line="line" :state="state" :failure="failure" @retry="logs.reload()">
		<template #status>
			<MStatusChip v-if="done" tone="success" label="Done" />
			<MStatusChip
				v-else-if="current"
				:tone="current.status === 'Overdue' ? 'warning' : 'neutral'"
				:label="current.status || 'Planned'"
			/>
		</template>
		<template #actions>
			<MButton
				v-if="done"
				variant="primary"
				:to="
					done.next
						? `/app/assets/maintenance/visits/new?task=${encodeURIComponent(done.next.key)}`
						: '/app/assets/maintenance'
				"
				>{{ done.next ? "Next task" : "Back to maintenance" }}</MButton
			>
			<MButton
				v-else
				variant="primary"
				:disabled="!current || save.pending.value || !can('assets', 'submit')"
				@click="save.run()"
				>Mark done</MButton
			>
		</template>
		<MBanner
			v-if="done"
			type="success"
			:message="`Logged on Asset Maintenance Log ${done.log.name}.${done.nextDue ? ` Next due ${formatDate(done.nextDue)}.` : ''}`"
		/>
		<MCard v-if="!done && current" title="Task">
			<MKeyValue :items="details" />
		</MCard>
		<MCard v-if="!done" title="Visit">
			<div class="grid max-w-xl gap-4">
				<p v-if="!current && logs.data.value && !choices.length" class="text-body text-muted">
					No maintenance task is open. Tasks come from an asset's
					<RouterLink to="/app/assets/maintenance-plans" class="text-brand hover:underline"
						>maintenance plan</RouterLink
					>.
				</p>
				<MField required v-else-if="!current" v-slot="f" label="Task">
					<MSelect
						v-model="taskKey"
						:id="f.id"
						:options="choices"
						placeholder="Choose the task you did"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField required v-slot="f" label="Status">
					<MSelect
						v-model="status"
						:id="f.id"
						required
						:options="[
							{ value: 'Completed', label: 'Completed' },
							{ value: 'Cancelled', label: 'Cancelled' },
						]"
					/>
				</MField>
				<MField required v-slot="f" label="Done on" :error="save.fieldError('completionDate')">
					<MDateInput
						v-model="completionDate"
						:id="f.id"
						:max="isoToday()"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="What was done" :error="save.fieldError('actionsPerformed')">
					<MTextarea v-model="actions" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
				</MField>
			</div>
		</MCard>
	</JobPage>
</template>
