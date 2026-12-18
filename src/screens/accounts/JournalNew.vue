<script setup lang="ts">
import { computed, ref } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { createDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { ApiError } from "../../api/client";
import { useAction, type ScreenState } from "../../layouts/states";
import { journalEntrySchema } from "../../shared";
import { sum } from "../../modules/money/amounts";
import { statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import AppTransactionForm from "../../modules/transactions/AppTransactionForm.vue";

// R2R.2.1 Post a journal. Saves a Journal Entry draft and submits it when posted. Held back (CAP-05, CAP-57):
// sending for approval and reversing on a date.
const router = useRouter();
const draft = ref<Record<string, unknown>>({});
const draftName = ref("");
const lines = computed(
	() => (Array.isArray(draft.value.lines) ? draft.value.lines : []) as Record<string, unknown>[],
);
const debit = computed(() => sum(lines.value.map((line) => String(line.debit ?? ""))));
const credit = computed(() => sum(lines.value.map((line) => String(line.credit ?? ""))));
const balanced = computed(() => debit.value === credit.value && debit.value !== "0.0000");

async function persist(submit: boolean) {
	const parsed = journalEntrySchema.safeParse(draft.value);
	if (!parsed.success)
		throw new ApiError(
			422,
			"Check the highlighted fields.",
			parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
		);
	if (submit && !balanced.value)
		throw new ApiError(422, "Total debit and total credit must match and be greater than zero.", []);
	if (!draftName.value) draftName.value = (await createDocument("Journal Entry")).name;
	await saveDraft("Journal Entry", draftName.value, { ...parsed.data, custom: custom.body() });
	if (submit) await submitDocument("Journal Entry", draftName.value);
	return draftName.value;
}
const save = useAction(() => persist(false));
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Journal Entry");
const post = useAction(() => persist(true));
const failure = computed(() => post.failure.value ?? save.failure.value);
const pending = computed(() => post.pending.value || save.pending.value);
const fieldErrors = computed(() =>
	Object.fromEntries((failure.value?.fieldErrors ?? []).map(({ field, message }) => [field, message])),
);
const state = computed<ScreenState>(() => {
	if (failure.value) return failure.value.state;
	return "default";
});
const chain = computed<ChainNode[]>(() => [
	{ job: "Journal", number: draftName.value || "New", state: "current" },
]);
const detailPath = () => `/app/finance/journals/${encodeURIComponent(draftName.value)}`;

async function saveForLater() {
	if (await save.run()) await router.push(detailPath());
}

async function postJournal() {
	if (await post.run()) await router.push(detailPath());
}
</script>

<template>
	<JobPage
		title="Journal Entry"
		:state="state"
		:failure="failure"
		:chain="chain"
		:status-line="statusLine(draftName ? 'Draft' : 'Not saved')"
	>
		<template #status><MStatusChip tone="neutral" :label="draftName ? 'Draft' : 'New'" /></template>
		<template #actions>
			<MButton :disabled="pending" @click="saveForLater">Save for later</MButton>
			<MButton
				variant="primary"
				:disabled="pending || !balanced || !can('accounts', 'submit')"
				@click="postJournal"
				>Post journal</MButton
			>
		</template>
		<AppTransactionForm v-model="draft" doctype="Journal Entry" :field-errors="fieldErrors" />
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
