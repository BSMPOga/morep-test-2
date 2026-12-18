<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MEmptyState, MStatusChip } from "../../components/morep";
import CustomFieldsGrid from "../../components/ui/CustomFieldsGrid.vue";
import WorkflowButtons from "../../components/ui/WorkflowButtons.vue";
import AppAttachments from "../../components/ui/AppAttachments.vue";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import { toFailure, type Failure } from "../../layouts/states";
import { can } from "../../modules/access/access";
import {
	customDocumentsPath,
	loadCustomDoctype,
	type CustomDoctype,
} from "../../modules/customization/customization";
import {
	amendDocument,
	cancelDocument,
	getDocument,
	saveDraft,
	submitDocument,
	type DocumentRow,
	type WorkflowInfo,
} from "../../modules/documents/documents.api";
import { blank, missingRequired, toBody } from "../../modules/masters/definitions";
import { statusLine } from "../../shared/format";
import { errorLines } from "../../shared";

// One record of a custom DocType (classic /desk/custom/:slug/:name): its fields, Save, and when submittable Submit,
// Cancel and Amend. An active workflow decides who edits it and offers its actions in place of Submit and Cancel.
const route = useRoute();
const slug = computed(() => String(route.params.slug));
const name = computed(() => String(route.params.name));
const type = ref<CustomDoctype | null>(null);
const doc = ref<DocumentRow | null>(null);
const draft = ref<Record<string, unknown>>({});
const saved = ref("");
const workflow = ref<WorkflowInfo | null>(null);
const loading = ref(true);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const message = ref("");
const refresh = ref(0);

const fields = computed(() => type.value?.fields ?? []);
const doctype = computed(() => type.value?.summary.name ?? "");
const listPath = computed(() => `${customDocumentsPath}/${slug.value}`);
const module = computed(() => type.value?.summary.module ?? "setup");
const flowState = computed(() => workflow.value?.state ?? null);
const isDraft = computed(() => doc.value?.docstatus === 0);
const snapshot = (values: Record<string, unknown>) => JSON.stringify(toBody(fields.value, values, true));
const dirty = computed(() => isDraft.value && snapshot(draft.value) !== saved.value);
const editable = computed(
	() => isDraft.value && can(module.value, "write") && (!flowState.value || workflow.value?.canEdit === true),
);
const submittable = computed(() => type.value?.summary.isSubmittable === true);
const status = computed(() => {
	if (dirty.value) return "Not Saved";
	if (flowState.value && isDraft.value) return flowState.value.name;
	return ["Draft", "Submitted", "Cancelled"][doc.value?.docstatus ?? 0];
});
const tone = computed(() =>
	dirty.value
		? "waiting"
		: doc.value?.docstatus === 1
			? "success"
			: doc.value?.docstatus === 2
				? "danger"
				: "neutral",
);
const actions = computed(() => ({
	save: editable.value && dirty.value,
	submit:
		submittable.value &&
		isDraft.value &&
		!dirty.value &&
		!workflow.value?.submitByWorkflow &&
		can(module.value, "submit"),
	cancel:
		submittable.value &&
		doc.value?.docstatus === 1 &&
		!workflow.value?.cancelByWorkflow &&
		can(module.value, "cancel"),
	amend: doc.value?.docstatus === 2 && can(module.value, "create"),
}));

function show(row: DocumentRow) {
	doc.value = row;
	draft.value = { ...blank(fields.value), ...(row.payload ?? {}) };
	saved.value = snapshot({ ...(row.payload ?? {}) });
}

async function load() {
	loading.value = true;
	failure.value = null;
	message.value = "";
	try {
		if (type.value?.summary.slug !== slug.value) type.value = await loadCustomDoctype(slug.value);
		if (type.value) show(await getDocument(type.value.summary.name, name.value));
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

const labels = {
	table: (key: string) => fields.value.find((f) => f.key === key)?.label,
	field: (key: string, table?: string) =>
		(table ? fields.value.find((f) => f.key === table)?.columns : fields.value)?.find((f) => f.key === key)
			?.label,
};

async function run(action: () => Promise<DocumentRow>, done: string) {
	busy.value = true;
	failure.value = null;
	message.value = "";
	try {
		show(await action());
		message.value = done;
		refresh.value += 1;
	} catch (cause) {
		const f = toFailure(cause);
		failure.value = f.fieldErrors.length
			? { ...f, message: "Fix these and try again:", details: errorLines(f.fieldErrors, labels) }
			: f;
	} finally {
		busy.value = false;
	}
}

function save() {
	const missing = missingRequired(fields.value, draft.value);
	if (missing.length) {
		failure.value = {
			state: "validation",
			message: "Fix these and try again:",
			fieldErrors: missing,
			details: errorLines(missing, labels),
		};
		return;
	}
	void run(() => saveDraft(doctype.value, name.value, toBody(fields.value, draft.value, true)), "Saved.");
}
const submit = () => run(() => submitDocument(doctype.value, name.value), "Submitted.");
const cancel = () => run(() => cancelDocument(doctype.value, name.value), "Cancelled.");
const amend = () => run(() => amendDocument(doctype.value, name.value), "Amended.");
const stepped = (_action: string, row: DocumentRow) => {
	show(row);
	refresh.value += 1;
};

watch(() => route.fullPath, load, { immediate: true });
const pageState = computed(() => {
	if (loading.value && !doc.value) return "loading" as const;
	if (failure.value && !doc.value) return failure.value.state;
	// An action's validation or rule block shows as the page's banner; other failures as the one below.
	if (failure.value && ["validation", "blocked"].includes(failure.value.state)) return failure.value.state;
	return "default" as const;
});
</script>

<template>
	<JobPage
		:title="doc ? `${doctype} · ${name}` : doctype || 'Custom document'"
		:status-line="doc ? statusLine(status, undefined, doc.createdAt) : undefined"
		:state="pageState"
		:failure="failure"
		@retry="load"
	>
		<template v-if="doc" #status><MStatusChip :tone="tone" :label="status" /></template>
		<template #actions>
			<MButton variant="tertiary" :to="listPath">Back to {{ doctype || "list" }}</MButton>
			<template v-if="doc">
				<MButton v-if="actions.cancel" variant="destructive" :disabled="busy" @click="cancel">Cancel</MButton>
				<MButton v-if="actions.amend" :disabled="busy" @click="amend">Amend</MButton>
				<WorkflowButtons
					:doctype="doctype"
					:name="name"
					:disabled="busy || dirty"
					@loaded="workflow = $event"
					@done="stepped"
				/>
				<MButton v-if="actions.save" variant="primary" :loading="busy" @click="save">Save</MButton>
				<MButton v-else-if="actions.submit" variant="primary" :loading="busy" @click="submit">Submit</MButton>
			</template>
		</template>
		<template #banner>
			<MBanner v-if="message" type="success" :message="message" />
			<MBanner
				v-if="failure && doc && !['validation', 'blocked'].includes(failure.state)"
				type="warning"
				:message="failure.message"
				:reference="failure.reference"
			/>
			<MBanner v-if="flowState?.message" type="info" :message="flowState.message" />
		</template>
		<MEmptyState
			v-if="!loading && !type"
			title="This custom document type does not exist"
			reason="It may have been renamed or removed. Open Custom documents to pick another."
		/>
		<template v-if="doc">
			<MCard :title="doctype">
				<CustomFieldsGrid v-model="draft" :fields="fields" :disabled="!editable" />
			</MCard>
			<MCard><AppAttachments :key="refresh" :doctype="doctype" :doc-name="name" /></MCard>
			<MCard><AppAuditLog :key="refresh" :doctype="doctype" :doc-name="name" /></MCard>
		</template>
	</JobPage>
</template>
