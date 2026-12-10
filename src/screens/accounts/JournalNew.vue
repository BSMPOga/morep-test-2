<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MLinkField,
	MStatusChip,
	MTextarea,
} from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { createDocument, saveDraft, submitDocument } from "../../modules/documents/documents.api";
import { ApiError } from "../../api/client";
import { useAction, type ScreenState } from "../../layouts/states";
import { journalEntrySchema } from "../../shared";
import { sum } from "../../modules/money/amounts";
import { formatMoney, statusLine } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { company } from "../../shell/me";
import { can } from "../../modules/access/access";

// R2R.2.1 Post a journal. Saves a Journal Entry draft and submits it when posted. Held back (CAP-05, CAP-57):
// sending for approval and reversing on a date.
interface Line {
	accountId: string;
	costCenterId: string;
	debit: string;
	credit: string;
}
const blank = (): Line => ({ accountId: "", costCenterId: "", debit: "", credit: "" });
const today = new Date().toISOString().slice(0, 10);
const postingDate = ref(today);
const userRemark = ref("");
const lines = reactive<Line[]>([blank(), blank()]);
const draftName = ref("");
const posted = ref("");

const debit = computed(() => sum(lines.map((l) => l.debit || "0")));
const credit = computed(() => sum(lines.map((l) => l.credit || "0")));
const balanced = computed(() => Number(debit.value) === Number(credit.value) && Number(debit.value) > 0);

async function persist(submit: boolean) {
	const parsed = journalEntrySchema.safeParse({
		postingDate: postingDate.value,
		userRemark: userRemark.value,
		lines: lines.map((l) => ({ ...l })),
	});
	if (!parsed.success)
		throw new ApiError(
			422,
			"Check the highlighted fields.",
			parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
		);
	if (!draftName.value) draftName.value = (await createDocument("Journal Entry")).name;
	await saveDraft("Journal Entry", draftName.value, parsed.data);
	if (submit) {
		await submitDocument("Journal Entry", draftName.value);
		posted.value = draftName.value;
	}
}
const save = useAction(() => persist(false));
const post = useAction(() => persist(true));
const saved = ref(false);
const failure = computed(() => post.failure.value ?? save.failure.value);
const pending = computed(() => post.pending.value || save.pending.value);
const fieldError = (i: number, key: string) =>
	failure.value?.fieldErrors.find((e) => e.field === `lines.${i}.${key}` || e.field === `${i}.${key}`)
		?.message;
const headerError = (key: string) => failure.value?.fieldErrors.find((e) => e.field === key)?.message;

async function saveForLater() {
	await save.run();
	saved.value = !save.failure.value;
}
const state = computed<ScreenState>(() => {
	if (posted.value) return "success";
	if (failure.value) return failure.value.state;
	return "default";
});
const chain = computed<ChainNode[]>(() => [
	{ job: "Journal", number: draftName.value || "New", state: posted.value ? "done" : "current" },
]);
const total = (v: string) => formatMoney(v, company.value?.currency);
</script>

<template>
	<JobPage
		title="Post a journal"
		:state="state"
		:failure="failure"
		:chain="chain"
		:status-line="statusLine(posted ? 'Posted' : 'Not posted yet', null, new Date())"
	>
		<template #status
			><MStatusChip :tone="posted ? 'success' : 'neutral'" :label="posted ? 'Posted' : 'Not posted yet'"
		/></template>
		<template #actions>
			<MButton :disabled="pending || !!posted" @click="saveForLater">Save for later</MButton>
			<MButton v-if="isOn('journalApproval')" disabled>Reverse on a date</MButton>
			<MButton
				variant="primary"
				:disabled="pending || !!posted || !can('accounts', 'submit')"
				@click="post.run()"
				>Post journal</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="posted"
				:message="`${posted} is posted.`"
				:next="{ label: 'Post another journal', to: '/app/finance/journals/new' }"
			/>
			<NextStepBar v-else-if="saved && !failure" :message="`Saved as ${draftName}. Nothing is posted yet.`" />
		</template>
		<MCard title="Lines">
			<div class="flex flex-col gap-4">
				<div
					v-for="(line, i) in lines"
					:key="i"
					class="grid grid-cols-1 gap-4 md:grid-cols-[2fr_1fr_1fr_1fr]"
				>
					<MField label="Account" :error="fieldError(i, 'accountId')" v-slot="f">
						<MLinkField
							v-model="line.accountId"
							doctype="Account"
							:pick="(o) => !o.isGroup"
							:id="f.id"
							:invalid="f.invalid"
						/>
					</MField>
					<MField label="Cost centre" :error="fieldError(i, 'costCenterId')" v-slot="f">
						<MLinkField v-model="line.costCenterId" doctype="Cost Center" :id="f.id" :invalid="f.invalid" />
					</MField>
					<MField label="Debit" :error="fieldError(i, 'debit')" v-slot="f">
						<MInput v-model="line.debit" kind="amount" :id="f.id" :invalid="f.invalid" />
					</MField>
					<MField label="Credit" :error="fieldError(i, 'credit')" v-slot="f">
						<MInput v-model="line.credit" kind="amount" :id="f.id" :invalid="f.invalid" />
					</MField>
				</div>
				<div><MButton variant="tertiary" @click="lines.push(blank())">Add a line</MButton></div>
			</div>
			<p class="text-right text-heading" :class="balanced ? 'text-ink' : 'text-danger'">
				Debit {{ total(debit) }} = Credit {{ total(credit) }} ·
				{{ balanced ? "balanced" : "not balanced" }}
			</p>
		</MCard>
		<MCard title="Why">
			<div class="grid max-w-xl grid-cols-1 gap-4 md:grid-cols-2">
				<MField label="Posting date" :error="headerError('postingDate')" v-slot="f">
					<MDateInput v-model="postingDate" :id="f.id" :invalid="f.invalid" />
				</MField>
				<MField label="Description" :error="headerError('userRemark')" v-slot="f">
					<MTextarea v-model="userRemark" :id="f.id" :invalid="f.invalid" />
				</MField>
			</div>
		</MCard>
	</JobPage>
</template>
