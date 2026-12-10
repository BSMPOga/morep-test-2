<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import { MButton, MCard, MInput, MStateView, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { showToast } from "../../components/morep/toast";
import { statusLine } from "../../shared/format";
import { readingStatus } from "../../shared";
import { can } from "../../modules/access/access";
import {
	decideInspection,
	explain,
	loadInspection,
	payloadOf,
	rowsOf,
	str,
	touched,
	type InspectionView,
} from "./stock-operations.api";

// QA.1.1 Inspect incoming goods: the readings of a quality inspection against its template. Accept submits it (the
// result follows the readings); Reject batch records a rejected result. Open one with ?id=<inspection name>, else the
// oldest inspection still waiting for the inspector.
const route = useRoute();
const wanted = computed(() => (typeof route.query.id === "string" ? route.query.id : undefined));
const {
	data,
	failure: loadFailure,
	state: loadState,
	reload,
} = useLoad<InspectionView | null>(
	() => loadInspection(wanted.value),
	(view) => view === null,
);
onMounted(reload);
watch(wanted, reload);

const typed = reactive<Record<string, string>>({});
watch(data, (view) => {
	if (view) for (const r of rowsOf(view.doc, "readings")) typed[str(r.id)] = str(r.reading);
});

const body = computed(() => (data.value ? payloadOf(data.value.doc) : {}));
const submitted = computed(() => (data.value?.doc.docstatus ?? 0) >= 1);
const manual = computed(() => body.value.manualInspection === true);

type Line = { id: string; check: string; spec: string; reading: string; result: "Accepted" | "Rejected" };
const lines = computed<Line[]>(() => {
	const view = data.value;
	if (!view) return [];
	return rowsOf(view.doc, "readings").map((r) => {
		const id = str(r.id);
		const numeric = r.numeric === true;
		const reading = typed[id] ?? str(r.reading);
		const min = str(r.minValue);
		const max = str(r.maxValue);
		return {
			id,
			check: view.parameters[str(r.parameterId)] ?? "",
			spec: numeric ? (min && min !== "0" ? `${min} to ${max}` : `≤ ${max}`) : str(r.value),
			reading,
			// A submitted or manual reading keeps its recorded status; an open one follows what was typed.
			result:
				submitted.value || r.manualInspection === true
					? ((str(r.status) || "Accepted") as Line["result"])
					: readingStatus({
							numeric,
							minValue: min,
							maxValue: max,
							value: str(r.value),
							reading,
						}),
		};
	});
});
const columns: TableColumn<Line>[] = [
	{ key: "check", label: "Check" },
	{ key: "spec", label: "Spec", width: "w-40" },
	{ key: "reading", label: "Reading", width: "w-40" },
	{ key: "result", label: "Result", kind: "status", width: "w-40" },
];
const failing = computed(() => lines.value.filter((l) => l.result === "Rejected").length);
const result = ref<"Accepted" | "Rejected" | null>(null);

const decide = useAction(async (accept: boolean) => {
	const view = data.value!;
	view.doc = await decideInspection(view.doc, accept, { ...typed });
	result.value = str(payloadOf(view.doc).status) === "Rejected" || !accept ? "Rejected" : "Accepted";
	showToast(`${view.doc.name} ${result.value.toLowerCase()}.`);
});
const canDecide = computed(() => can("stock", "submit"));

const title = computed(() =>
	data.value
		? `Inspect ${data.value.item}${data.value.reference ? ` from ${data.value.reference}` : ""}`
		: "Inspect incoming goods",
);
const subtitle = computed(() => {
	const view = data.value;
	if (!view) return undefined;
	const samples = str(body.value.sampleSize);
	return [view.template ? `Template: ${view.template}` : "", samples ? `${samples} samples` : ""]
		.filter(Boolean)
		.join(" · ");
});
const chip = computed(() => {
	const status = str(body.value.status);
	if (submitted.value)
		return status === "Rejected"
			? { tone: "danger" as const, label: "Rejected" }
			: { tone: "success" as const, label: "Accepted" };
	return { tone: "waiting" as const, label: "Waiting on you" };
});
const line = computed(() =>
	data.value ? statusLine(chip.value.label, null, touched(data.value.doc)) : undefined,
);

const state = computed<ScreenState>(() => {
	if (loadState.value !== "default") return loadState.value;
	const f = decide.failure.value;
	if (f) return f.state;
	if (result.value) return "success";
	return "default";
});
const failure = computed(() => explain(decide.failure.value ?? loadFailure.value));
</script>

<template>
	<JobPage
		:title="title"
		:subtitle="subtitle"
		:status-line="submitted ? line : undefined"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="data" :tone="chip.tone" :label="chip.label" />
		</template>
		<template #actions>
			<template v-if="data && !submitted && canDecide">
				<MButton :disabled="decide.pending.value" @click="decide.run(false)">Reject batch</MButton>
				<MButton
					variant="primary"
					:loading="decide.pending.value"
					:disabled="failing > 0 && !manual"
					:title="failing > 0 ? 'A reading failed: reject the batch instead.' : undefined"
					@click="decide.run(true)"
				>
					Accept batch
				</MButton>
			</template>
		</template>

		<MStateView
			v-if="state === 'empty'"
			state="empty"
			empty-title="Nothing waiting for inspection"
			empty-reason="Every incoming inspection has been decided."
		/>
		<template v-else-if="data">
			<NextStepBar
				v-if="state === 'success'"
				:message="`${data.doc.name} is ${result?.toLowerCase()}.`"
				:next="{ label: 'Back to receiving goods', to: '/app/stock/receive' }"
			/>
			<MCard title="Readings">
				<MTable :columns="columns" :rows="lines" caption="Readings" row-key="id">
					<template #cell-reading="{ row }">
						<template v-if="!submitted && !manual">
							<label :for="`reading-${row.id}`" class="sr-only">Reading for {{ row.check }}</label>
							<MInput :id="`reading-${row.id}`" v-model="typed[row.id as string]" />
						</template>
						<template v-else>{{ row.reading }}</template>
					</template>
					<template #cell-result="{ row }">
						<MStatusChip v-if="row.result === 'Accepted'" tone="success" label="Pass" />
						<MStatusChip v-else tone="warning" label="Rejected" />
					</template>
				</MTable>
			</MCard>
		</template>
	</JobPage>
</template>
