<script setup lang="ts">
import { sameRecord } from "../../shared/format";
import { documentPayloadSchemas, errorLines } from "../../shared";
import { TRANSACTION_FORMS, wholeNumbers } from "../../modules/transactions/forms";
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import AppAttachments from "../../components/ui/AppAttachments.vue";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import PrintPreview from "../../components/ui/PrintPreview.vue";
import JobPage from "../../layouts/JobPage.vue";
import type { Failure } from "../../layouts/states";
import { toFailure } from "../../layouts/states";
import { can } from "../../modules/access/access";
import {
	amendDocument,
	cancelDocument,
	getDocument,
	saveDraft,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { doctypeFor } from "../../modules/documents/doctypes";
import MButton from "../../components/morep/MButton.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MCard from "../../components/morep/MCard.vue";
import MStateView from "../../components/morep/MStateView.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import AppTransactionForm from "../../modules/transactions/AppTransactionForm.vue";
import { statusTone } from "../../screens/buying/buying.api";
import { statusLine } from "../../shared/format";
import { toUnits } from "../../modules/money/amounts";
import WorkflowButtons from "../../components/ui/WorkflowButtons.vue";
import CustomFieldsGrid from "../../components/ui/CustomFieldsGrid.vue";
import type { WorkflowInfo } from "../../modules/documents/documents.api";
import { getMeta, toFields } from "../../modules/customization/customization";
import { missingRequired, toBody, type Field } from "../../modules/masters/definitions";

const route = useRoute();
const router = useRouter();
const definition = computed(() => doctypeFor(String(route.meta.doctype))!);
const name = computed(() => String(route.params.name));
const listPath = computed(() => String(route.meta.listPath ?? definition.value.path));
const detailPath = computed(() => String(route.meta.detailPath ?? listPath.value));
const title = computed(() => `${String(route.meta.documentLabel ?? definition.value.label)} · ${name.value}`);
const doc = ref<DocumentRow | null>(null);
const draft = ref<Record<string, unknown>>({});
const loadFailure = ref<Failure | null>(null);
const operationFailure = ref<Failure | null>(null);
const message = ref("");
const loading = ref(true);
const busy = ref(false);
const refresh = ref(0);
// Under an active workflow, the workflow decides who edits the document and offers its actions in place of Submit
// and Cancel. Custom fields show in their own card and save as the body's `custom`.
const workflow = ref<WorkflowInfo | null>(null);
const flow = ref<InstanceType<typeof WorkflowButtons> | null>(null);
const flowState = computed(() => workflow.value?.state ?? null);
const customFields = ref<Field[]>([]);
const customValues = computed({
	get: () => (draft.value.custom ?? {}) as Record<string, unknown>,
	set: (value) => (draft.value = { ...draft.value, custom: value }),
});

const isDraft = computed(() => doc.value?.docstatus === 0);
const ownStatus = computed(() => String(doc.value?.payload?.status ?? ""));
const dirty = computed(() => isDraft.value && !sameRecord(draft.value, doc.value?.payload ?? {}));
const editable = computed(
	() =>
		isDraft.value &&
		(flowState.value ? workflow.value?.canEdit === true : ownStatus.value !== "Pending Approval"),
);
const journalBalanced = computed(() => {
	if (definition.value.doctype !== "Journal Entry") return true;
	const debit = toUnits(String(doc.value?.payload?.totalDebit ?? "0"));
	const credit = toUnits(String(doc.value?.payload?.totalCredit ?? "0"));
	return debit > 0n && debit === credit;
});
const status = computed(() => {
	if (!doc.value) return "Draft";
	if (flowState.value && isDraft.value) return flowState.value.name;
	return ownStatus.value || ["Draft", "Submitted", "Cancelled"][doc.value.docstatus] || "Draft";
});
const actions = computed(() => ({
	save: editable.value && can(definition.value.module, "write") && dirty.value,
	submit:
		isDraft.value &&
		!dirty.value &&
		journalBalanced.value &&
		definition.value.submit !== false &&
		ownStatus.value !== "Pending Approval" &&
		!workflow.value?.submitByWorkflow &&
		can(definition.value.module, "submit"),
	cancel:
		doc.value?.docstatus === 1 && !workflow.value?.cancelByWorkflow && can(definition.value.module, "cancel"),
	amend: doc.value?.docstatus === 2 && can(definition.value.module, "create"),
}));
const fieldErrors = computed(() =>
	Object.fromEntries((failure.value?.fieldErrors ?? []).map(({ field, message }) => [field, message])),
);
// The API's "No selling exchange rate from CAD to NGN on or before …" in plain words, with the rate field to type in.
const failure = computed(() => {
	const f = operationFailure.value ?? loadFailure.value;
	const pair = /exchange rate from ([A-Z]{3}) to ([A-Z]{3})/i.exec(f?.message ?? "");
	if (!f || !pair) return f;
	const [from, to] = [pair[1]!.toUpperCase(), pair[2]!.toUpperCase()];
	return {
		...f,
		state: "validation" as const,
		message: `This document is in ${from}, but there is no ${from} to ${to} exchange rate yet. Type how many ${to} one ${from} is worth in "Exchange Rate" below and save again. To skip this next time, add the rate in Currency exchange.`,
		fieldErrors: [{ field: "conversionRate", message: `Enter the ${from} to ${to} rate` }],
	};
});
const state = computed(() => {
	if (loading.value && !doc.value) return "loading" as const;
	if (failure.value) return failure.value.state;
	return "default" as const;
});
const screenStatus = computed(() => ({
	label: dirty.value ? "Not Saved" : status.value,
	tone: dirty.value ? ("waiting" as const) : statusTone(status.value),
}));
const line = computed(() =>
	doc.value ? statusLine(status.value, undefined, doc.value.createdAt) : undefined,
);

async function load() {
	loading.value = true;
	loadFailure.value = null;
	try {
		const [row, meta] = await Promise.all([
			getDocument(definition.value.doctype, name.value),
			getMeta(definition.value.doctype).catch(() => null),
		]);
		doc.value = row;
		draft.value = { ...(row.payload ?? {}) };
		customFields.value = toFields(meta?.fields ?? []);
	} catch (cause) {
		loadFailure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

async function run(action: () => Promise<DocumentRow>, success: string) {
	busy.value = true;
	operationFailure.value = null;
	loadFailure.value = null;
	message.value = "";
	try {
		const result = await action();
		if (result.name !== name.value) {
			await router.push(`${detailPath.value}/${encodeURIComponent(result.name)}`);
			return;
		}
		if (await openSubmitted(result)) return;
		doc.value = result;
		draft.value = { ...(result.payload ?? {}) };
		await flow.value?.reload();
		message.value = success;
		refresh.value += 1;
	} catch (cause) {
		operationFailure.value = described(toFailure(cause));
	} finally {
		busy.value = false;
	}
}

// The form's own names for a section and a field, so an error says where it is in words on the screen.
const form = computed(() => TRANSACTION_FORMS[definition.value.doctype]);
const labels = {
	table: (key: string) => form.value?.tables.find((table) => table.key === key)?.label,
	field: (key: string, table?: string) =>
		(table ? form.value?.tables.find((t) => t.key === table)?.columns : form.value?.header)?.find(
			(field) => field.key === key,
		)?.label,
};
const described = (failure: Failure): Failure =>
	failure.fieldErrors.length
		? { ...failure, message: "Fix these and try again:", details: errorLines(failure.fieldErrors, labels) }
		: failure;

const withNumbers = (values: Record<string, unknown>) =>
	form.value ? wholeNumbers(form.value, values) : values;

function save() {
	operationFailure.value = null;
	message.value = "";
	const schema = documentPayloadSchemas[definition.value.doctype as keyof typeof documentPayloadSchemas];
	const parsed = schema.safeParse(withNumbers(draft.value));
	if (!parsed.success) {
		const fieldErrors = parsed.error.issues.map((issue) => ({
			field: issue.path.join("."),
			message: issue.message,
		}));
		operationFailure.value = described({ state: "validation", message: "", fieldErrors });
		return;
	}
	const missing = missingRequired(customFields.value, customValues.value);
	if (missing.length) {
		operationFailure.value = described({ state: "validation", message: "", fieldErrors: missing });
		return;
	}
	const body = { ...parsed.data, custom: toBody(customFields.value, customValues.value, true) };
	void run(() => saveDraft(definition.value.doctype, name.value, body), "Saved.");
}

const submit = () => run(() => submitDocument(definition.value.doctype, name.value), "Submitted.");
const cancel = () => run(() => cancelDocument(definition.value.doctype, name.value), "Cancelled.");
const amend = () => run(() => amendDocument(definition.value.doctype, name.value), "Amended.");

const changed = async (updated: DocumentRow) => {
	if (await openSubmitted(updated)) return;
	doc.value = updated;
	draft.value = { ...(updated.payload ?? {}) };
	void flow.value?.reload();
	operationFailure.value = null;
	message.value = "Updated.";
	refresh.value += 1;
};
// A workflow action: the buttons confirm it in a toast.
const stepped = async (_action: string, updated: DocumentRow) => {
	await changed(updated);
	message.value = "";
};
// meta.submittedPath: once a draft is submitted (Submit, or a workflow's Approve), its own page shows what comes
// next (a purchase order: Receive goods, Create supplier invoice), so the form hands over to it.
async function openSubmitted(result: DocumentRow) {
	const to = route.meta.submittedPath as string | undefined;
	if (!to || doc.value?.docstatus !== 0 || result.docstatus !== 1) return false;
	await router.push(`${to}/${encodeURIComponent(result.name)}`);
	return true;
}
const actionError = (text: string) => {
	operationFailure.value = { state: "error", message: text, fieldErrors: [] };
};
const actionsComponent = computed(() => definition.value.actions);
onMounted(load);
</script>

<template>
	<JobPage :title="title" :status-line="line" :state="state" :failure="failure" @retry="load">
		<template #status>
			<MStatusChip :tone="screenStatus.tone" :label="screenStatus.label" />
		</template>
		<template #actions>
			<MButton variant="tertiary" :to="listPath"
				>Back to {{ String(route.meta.title ?? definition.label) }}</MButton
			>
			<MButton
				v-if="definition.doctype === 'Work Order' && isDraft && !dirty && can(definition.module, 'submit')"
				variant="primary"
				:to="`/app/production/work-orders/${encodeURIComponent(name)}/release`"
				>Review materials and release</MButton
			>
			<MButton
				v-if="definition.doctype === 'Job Card' && doc?.docstatus === 0 && can(definition.module, 'write')"
				variant="primary"
				:to="`/app/production/job-cards/${encodeURIComponent(name)}`"
				>Record output</MButton
			>
			<MButton v-if="actions.cancel" variant="destructive" :disabled="busy" @click="cancel">Cancel</MButton>
			<MButton v-if="actions.amend" variant="secondary" :disabled="busy" @click="amend">Amend</MButton>
			<component
				:is="actionsComponent"
				v-if="actionsComponent && doc"
				:doc="doc"
				:dirty="dirty"
				own-workflow
				@changed="changed"
				@error="actionError"
			/>
			<WorkflowButtons
				v-if="doc"
				ref="flow"
				:doctype="definition.doctype"
				:name="name"
				:disabled="busy || dirty"
				@loaded="workflow = $event"
				@done="stepped"
			/>
			<MButton v-if="actions.save" variant="primary" :loading="busy" @click="save">Save</MButton>
			<MButton v-else-if="actions.submit" variant="primary" :loading="busy" @click="submit">Submit</MButton>
		</template>
		<template #banner>
			<MBanner v-if="message" type="success" :message="message" />
			<MBanner v-if="flowState?.message" type="info" :message="flowState.message" />
		</template>
		<MStateView v-if="state === 'empty'" state="empty" empty-title="Document not found" />
		<template v-if="doc">
			<AppTransactionForm
				v-model="draft"
				:doctype="definition.doctype"
				:disabled="!editable"
				:field-errors="fieldErrors"
			/>
			<MCard v-if="customFields.length" title="Custom fields">
				<CustomFieldsGrid v-model="customValues" :fields="customFields" :disabled="!editable" />
			</MCard>
			<MCard title="Print">
				<PrintPreview :doctype="definition.doctype" :name="name" />
			</MCard>
			<MCard><AppAttachments :key="refresh" :doctype="definition.doctype" :doc-name="name" /></MCard>
			<MCard><AppAuditLog :key="refresh" :doctype="definition.doctype" :doc-name="name" /></MCard>
		</template>
	</JobPage>
</template>
