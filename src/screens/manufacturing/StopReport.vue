<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MField from "../../components/morep/MField.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MSelect from "../../components/morep/MSelect.vue";
import MTextarea from "../../components/morep/MTextarea.vue";
import { can } from "../../modules/access/access";
import { flags } from "../../shared/flags";
import { STOP_REASONS } from "../../shared";
import { statusLine } from "../../shared/format";
import { firstName } from "../../shell/me";
import { namesOf, reportStop } from "./manufacturing.api";

// PHONE.7.1 Report a stop: which workstation stopped, why and what happened. Makes a Downtime Entry that stays open
// (no To Time) until the fix. Add photo is held back behind the stopPhoto flag (CAP-01).
const route = useRoute();
const form = reactive({
	workstationId: typeof route.query.workstation === "string" ? route.query.workstation : "",
	stopReason: "Machine malfunction" as string,
	remarks: "",
});
const reasons = STOP_REASONS.map((reason) => ({ value: reason, label: reason }));
const station = useLoad(async () =>
	form.workstationId
		? ((await namesOf("Workstation", [form.workstationId])).get(form.workstationId) ?? "")
		: "",
);
onMounted(station.reload);

const started = new Date();
const reported = ref("");
const send = useAction(async () => {
	const made = await reportStop({ ...form });
	reported.value = made.name;
	await station.reload();
});
const jobLink = computed(() =>
	typeof route.query.job === "string"
		? `/app/production/job-cards/${encodeURIComponent(route.query.job)}`
		: "/app/home",
);
const title = computed(() => (station.data.value ? `${station.data.value} stopped` : "Report a stop"));
</script>

<template>
	<JobPage
		:title="title"
		:status-line="statusLine(`From ${started.toTimeString().slice(0, 5)}`, `reported by ${firstName}`)"
		:state="send.failure.value?.state ?? 'default'"
		:failure="send.failure.value"
	>
		<template #actions>
			<MButton
				v-if="!reported"
				class="hidden md:inline-flex"
				variant="primary"
				:disabled="!form.workstationId || !can('manufacturing', 'create')"
				:loading="send.pending.value"
				@click="send.run()"
				>Send report</MButton
			>
		</template>
		<!-- Phone (PHONE.7.1): the same Primary, pinned above the tab bar. -->
		<template v-if="!reported" #footer>
			<div class="md:hidden">
				<MButton
					variant="primary"
					size="touch"
					block
					:disabled="!form.workstationId || !can('manufacturing', 'create')"
					:loading="send.pending.value"
					@click="send.run()"
					>Send report</MButton
				>
			</div>
		</template>
		<NextStepBar
			v-if="reported"
			:message="`Stop ${reported} reported. The workstation shows as stopped until the fix is recorded.`"
			:next="{ label: 'Back to the job', to: jobLink }"
		/>
		<MCard v-if="!reported">
			<div class="flex flex-col gap-4">
				<MField v-slot="f" label="Workstation" required :error="send.fieldError('workstationId')">
					<MLinkField
						:id="f.id"
						v-model="form.workstationId"
						doctype="Workstation"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						@update:model-value="station.reload"
					/>
				</MField>
				<MField required v-slot="f" label="Reason" :error="send.fieldError('stopReason')">
					<MSelect
						:id="f.id"
						v-model="form.stopReason"
						:options="reasons"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="What happened" :error="send.fieldError('remarks')">
					<MTextarea
						:id="f.id"
						v-model="form.remarks"
						:rows="3"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MButton v-if="flags.stopPhoto" icon="camera" block disabled>Add photo</MButton>
			</div>
		</MCard>
	</JobPage>
</template>
