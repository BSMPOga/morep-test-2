<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad, type Failure } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MDialog from "../../components/morep/MDialog.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MMetricTile from "../../components/morep/MMetricTile.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import { can } from "../../modules/access/access";
import { cancelDocument } from "../../modules/documents/documents.api";
import { flags } from "../../shared/flags";
import { formatTime } from "../../shared/format";
import { loadJobCard, recordOutput } from "./manufacturing.api";

// PHONE.6.1 Record output on a job (shop floor tablet): good and scrap pieces for a job card. One screen for its
// states: default, validation error, blocked by a rule, success and (with the offlineQueue flag) offline queued.
const route = useRoute();
const name = computed(() => String(route.params.id));
const { data, state, failure, reload } = useLoad(() => loadJobCard(name.value));
onMounted(reload);

const good = ref("");
const scrap = ref("0");
watch(
	() => data.value?.forQuantity,
	(quantity) => {
		if (quantity !== undefined && !good.value) good.value = String(quantity);
	},
);

const online = ref(typeof navigator === "undefined" ? true : navigator.onLine);
const setOnline = () => {
	online.value = navigator.onLine;
	if (online.value) void flushQueue();
};
onMounted(() => {
	window.addEventListener("online", setOnline);
	window.addEventListener("offline", setOnline);
});
onBeforeUnmount(() => {
	window.removeEventListener("online", setOnline);
	window.removeEventListener("offline", setOnline);
});

// Offline queue (CAP-26, behind the offlineQueue flag): the record waits in this browser and posts when back online.
const QUEUE = "morep.queue.job-card";
const queued = ref(readQueue().filter((item) => item.card === name.value).length > 0);
function readQueue(): { card: string; good: number }[] {
	try {
		return JSON.parse(localStorage.getItem(QUEUE) ?? "[]");
	} catch {
		return [];
	}
}
const offlineMode = computed(() => flags.offlineQueue && !online.value);
async function flushQueue() {
	const waiting = readQueue().filter((item) => item.card === name.value);
	if (!waiting.length || !data.value) return;
	localStorage.setItem(QUEUE, JSON.stringify(readQueue().filter((item) => item.card !== name.value)));
	queued.value = false;
	for (const item of waiting) {
		await recorded(item.good);
	}
}

const recordedAt = ref<Date | null>(null);
const recordNow = useAction(recorded);
async function recorded(total: number) {
	const card = data.value!;
	const delta = total - card.completed;
	await recordOutput(card, delta);
	recordedAt.value = new Date();
	await reload();
}

const goodCount = computed(() => Number(good.value) || 0);
const scrapCount = computed(() => Number(scrap.value) || 0);
const tooMany = computed(() => !!data.value && goodCount.value + scrapCount.value > data.value.forQuantity);
const tooManyMessage = computed<Failure | null>(() =>
	tooMany.value
		? {
				state: "validation",
				fieldErrors: [],
				message: `Good + scrap (${goodCount.value + scrapCount.value}) is more than the job quantity (${data.value!.forQuantity}).`,
			}
		: null,
);
const submitted = computed(() => data.value?.doc.docstatus === 1);
const canRecord = computed(
	() =>
		!!data.value &&
		!submitted.value &&
		!tooMany.value &&
		goodCount.value > data.value.completed &&
		can("manufacturing", "write"),
);
async function record() {
	if (!data.value) return;
	if (offlineMode.value) {
		localStorage.setItem(
			QUEUE,
			JSON.stringify([...readQueue(), { card: name.value, good: goodCount.value }]),
		);
		queued.value = true;
		return;
	}
	await recordNow.run(goodCount.value);
}

const reversing = ref(false);
const reverse = useAction(async () => {
	await cancelDocument("Job Card", name.value);
	reversing.value = false;
	recordedAt.value = null;
	await reload();
});

const minutes = (value: number) => {
	const hours = Math.floor(value / 60);
	const rest = Math.round(value % 60);
	return hours ? `${hours} h ${rest} min` : `${rest} min`;
};
const screenState = computed(() => {
	if (state.value !== "default") return state.value;
	const fail = recordNow.failure.value ?? reverse.failure.value;
	if (fail) return fail.state;
	if (tooManyMessage.value) return "validation";
	if (queued.value || offlineMode.value) return "offline";
	if (recordedAt.value) return "success";
	return "default";
});
const chip = computed(() => {
	if (submitted.value) return { tone: "success" as const, label: "Done" };
	if (recordNow.failure.value?.state === "blocked") return { tone: "danger" as const, label: "Blocked" };
	return { tone: "info" as const, label: data.value?.status === "Open" ? "Open" : "In progress" };
});
</script>

<template>
	<JobPage
		:title="`${name}${data?.operation ? ` · ${data.operation}` : ''}`"
		:status-line="
			data
				? [
						data.station ? `Station ${data.station}` : '',
						data.startedAt ? `started ${formatTime(data.startedAt)}` : '',
						data.workOrder,
					]
						.filter(Boolean)
						.join(' · ')
				: undefined
		"
		:state="screenState"
		:failure="recordNow.failure.value ?? reverse.failure.value ?? tooManyMessage ?? failure"
		@retry="reload"
	>
		<template #status><MStatusChip v-if="data" :tone="chip.tone" :label="chip.label" /></template>
		<template #actions>
			<MButton
				v-if="data"
				variant="secondary"
				:to="`/app/production/job-card-details/${encodeURIComponent(name)}`"
				>Full details</MButton
			>
			<MButton
				v-if="data"
				:to="`/app/production/stops/new?workstation=${data.stationId}&job=${encodeURIComponent(name)}`"
				>Report a stop</MButton
			>
			<MButton v-if="submitted" :disabled="!can('manufacturing', 'cancel')" @click="reversing = true"
				>Reverse</MButton
			>
			<MButton
				v-if="!submitted"
				class="hidden md:inline-flex"
				variant="primary"
				:disabled="!canRecord"
				:loading="recordNow.pending.value"
				@click="record"
				>{{ offlineMode ? "Queue record" : "Record" }} {{ goodCount }} done</MButton
			>
			<MButton v-else class="hidden md:inline-flex" variant="primary" to="/app/home"
				>Next: back to my work</MButton
			>
		</template>
		<!-- Phone (PHONE.6.1): the same Primary, pinned above the tab bar. -->
		<template #footer>
			<div class="md:hidden">
				<MButton
					v-if="!submitted"
					variant="primary"
					size="touch"
					block
					:disabled="!canRecord"
					:loading="recordNow.pending.value"
					@click="record"
					>{{ offlineMode ? "Queue record" : "Record" }} {{ goodCount }} done</MButton
				>
				<MButton v-else variant="primary" size="touch" block to="/app/home">Next: back to my work</MButton>
			</div>
		</template>
		<NextStepBar
			v-if="recordedAt && screenState === 'success'"
			:message="`${data?.completed ?? 0} recorded at ${formatTime(recordedAt)}.`"
		/>

		<div v-if="data" class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<MMetricTile
				label="Done"
				:value="`${data.completed} of ${data.forQuantity}`"
				:change="`${Math.max(data.forQuantity - data.completed, 0)} to go`"
				definition="Good pieces recorded on this job card."
				refresh="Live"
				:to="data.workOrder ? `/app/production/work-orders/${data.workOrder}/finish` : undefined"
				link-label="Open documents"
			/>
			<MMetricTile
				label="Time"
				:value="minutes(data.minutes)"
				:change="data.planMinutes ? `plan ${minutes(data.planMinutes)}` : undefined"
				definition="Time logged on this job."
				refresh="Live"
			/>
		</div>
		<MCard v-if="data" title="Record">
			<div class="flex flex-wrap gap-4">
				<div class="w-side">
					<MField required v-slot="f" label="Good" :error="recordNow.fieldError('completedQty')">
						<MInput
							:id="f.id"
							v-model="good"
							kind="quantity"
							:disabled="submitted"
							:described-by="f.describedBy"
							:invalid="f.invalid || tooMany"
						/>
					</MField>
				</div>
				<div class="w-side">
					<MField
						v-slot="f"
						label="Scrap"
						help="Scrap is not recorded by the API yet; it only counts toward the job quantity check."
					>
						<MInput
							:id="f.id"
							v-model="scrap"
							kind="quantity"
							:disabled="submitted"
							:described-by="f.describedBy"
							:invalid="tooMany"
						/>
					</MField>
				</div>
			</div>
		</MCard>

		<MDialog
			v-model:open="reversing"
			title="Reverse this job card?"
			description="The recorded quantity and time come off the work order's operation."
		>
			<template #actions>
				<MButton @click="reversing = false">Keep it</MButton>
				<MButton variant="destructive" :loading="reverse.pending.value" @click="reverse.run()"
					>Reverse</MButton
				>
			</template>
		</MDialog>
	</JobPage>
</template>
