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
	MSelect,
	MStatusChip,
	MTextarea,
} from "../../components/morep";
import { formatDate, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { getDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { me } from "../../shell/me";
import { useAction, useLoad } from "../../layouts/states";
import { openLogs, type OpenLog } from "./assets.api";
import { isoToday } from "./assets";

// MNT.1.2 Record a maintenance visit: complete a planned task (date and what was done) and submit its log. The API
// then moves the task's next due date on and opens the next log.
const route = useRoute();
const logName = ref(String(route.query.log ?? ""));
const completionDate = ref(isoToday());
const actions = ref("");
const done = ref<{ log: OpenLog; doneAt: string; nextDue: string | null; next: OpenLog | null } | null>(null);

const logs = useLoad(openLogs);
onMounted(() => void logs.reload());
const current = computed(() => logs.data.value?.find((l) => l.name === logName.value) ?? null);
const choices = computed(() =>
	(logs.data.value ?? []).map((l) => ({
		value: l.name,
		label: `${l.assetName} · ${l.task} · due ${formatDate(l.due)}`,
	})),
);
const label = (l: OpenLog) => `${l.assetName} ${l.task}`.trim();

const save = useAction(async () => {
	const log = current.value!;
	const doc = await getDocument("Asset Maintenance Log", log.name);
	const body = {
		assetMaintenanceId: doc.payload?.assetMaintenanceId,
		taskId: doc.payload?.taskId,
		maintenanceStatus: "Completed",
		completionDate: completionDate.value,
		actionsPerformed: actions.value,
	};
	await saveDraft(doc.doctype, doc.name, body);
	await submitDocument(doc.doctype, doc.name);
	const after = await openLogs();
	const sameTask = after.filter((l) => l.assetName === log.assetName && l.task === log.task);
	done.value = {
		log,
		doneAt: new Date().toISOString(),
		nextDue: sameTask[0]?.due ?? null,
		next: after.find((l) => l.name !== log.name && l.due <= isoToday()) ?? null,
	};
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
			<MStatusChip v-else tone="neutral" label="Planned" />
		</template>
		<template #actions>
			<MButton
				v-if="done"
				variant="primary"
				:to="
					done.next
						? `/app/assets/maintenance/visits/new?log=${encodeURIComponent(done.next.name)}`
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
		<MCard v-else title="Visit">
			<div class="grid max-w-xl gap-4">
				<p v-if="!current && logs.data.value && !choices.length" class="text-body text-muted">
					No maintenance task is open. Tasks come from an asset's
					<RouterLink to="/app/assets/maintenance-plans" class="text-brand hover:underline"
						>maintenance plan</RouterLink
					>.
				</p>
				<MField v-else-if="!current" v-slot="f" label="Task">
					<MSelect
						v-model="logName"
						:id="f.id"
						:options="choices"
						placeholder="Choose the task you did"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Done on" :error="save.fieldError('completionDate')">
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
