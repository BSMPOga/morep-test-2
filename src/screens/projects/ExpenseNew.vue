<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { z } from "zod";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, type Failure, type ScreenState } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MConfidence from "../../components/morep/MConfidence.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import { flags } from "../../shared/flags";
import { formatDateTime } from "../../shared/format";
import { company, me } from "../../shell/me";
import { firstExpenseType, myEmployee, sendExpense, type NewExpense } from "./projects.api";

// PHONE.4.1 Snap a receipt (Figma 20:5770, 20:5887, 20:6003, 20:6119, 20:6233): one screen, the state comes from
// the data. Reading the photo with AI (CAP-21, CAP-01) is held back behind receiptReading; until then the person
// types what is on the receipt. Offline sends are queued on the phone when offlineQueue is on (CAP-26).
const amount = z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter an amount with up to 2 decimal places");
const form = reactive({ merchant: "", total: "", hst: "", projectId: "" });
const online = ref(typeof navigator === "undefined" ? true : navigator.onLine);
const setOnline = () => (online.value = navigator.onLine);
onMounted(() => {
	window.addEventListener("online", setOnline);
	window.addEventListener("offline", setOnline);
	void flushQueue();
});
onBeforeUnmount(() => {
	window.removeEventListener("online", setOnline);
	window.removeEventListener("offline", setOnline);
});

const QUEUE = "morep.expenseQueue";
const queued = ref(false);
const readQueue = (): NewExpense[] => {
	try {
		return JSON.parse(localStorage.getItem(QUEUE) ?? "[]") as NewExpense[];
	} catch {
		return [];
	}
};
async function flushQueue() {
	if (!flags.offlineQueue || !navigator.onLine) return;
	const items = readQueue();
	localStorage.removeItem(QUEUE);
	for (const item of items) await sendExpense(item).catch(() => undefined);
}

const photoTaken = new Date();
const today = new Date().toISOString().slice(0, 10);
const localError = ref<Failure | null>(null);
const localFields = ref<Record<string, string>>({});

// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Expense Claim");
const send = useAction(async () => {
	localError.value = null;
	localFields.value = {};
	const issues: Record<string, string> = {};
	if (!form.merchant.trim()) issues.merchant = "Enter who you paid";
	const total = amount.safeParse(form.total);
	if (!total.success) issues.total = total.error.issues[0]!.message;
	if (form.hst) {
		const hst = amount.safeParse(form.hst);
		if (!hst.success) issues.hst = hst.error.issues[0]!.message;
		else if (total.success && Number(form.hst) > Number(form.total))
			issues.hst = "HST is more than the total. Check the HST.";
	}
	if (Object.keys(issues).length) {
		localFields.value = issues;
		localError.value = {
			state: "validation",
			message: "Check the highlighted fields.",
			fieldErrors: [],
		};
		return undefined;
	}
	const employee = me.value ? await myEmployee(me.value.id) : null;
	const typeId = await firstExpenseType();
	if (!employee || !typeId) {
		localError.value = {
			state: "blocked",
			message: !employee
				? "Your user is not linked to an employee, so a claim cannot be made in your name. Ask your administrator to link you."
				: "No expense claim type is set up yet. Ask your administrator to add one.",
			fieldErrors: [],
		};
		return undefined;
	}
	const expense: NewExpense = {
		employeeId: employee.id,
		expenseTypeId: typeId,
		merchant: form.merchant.trim(),
		total: form.total,
		hst: form.hst,
		projectId: form.projectId || null,
		date: today,
		custom: custom.body(),
	};
	if (!navigator.onLine) {
		localStorage.setItem(QUEUE, JSON.stringify([...readQueue(), expense]));
		queued.value = true;
		return "queued";
	}
	return sendExpense(expense);
});

const sentName = ref<string | null>(null);
const sentAt = ref<Date | null>(null);
async function onSend() {
	const result = await send.run();
	if (result && result !== "queued") {
		sentName.value = (result as { name: string }).name;
		sentAt.value = new Date();
	}
}

function fieldError(field: string) {
	return localFields.value[field] ?? send.fieldError(field === "total" ? "amount" : field);
}

// Own failures (not an employee, nothing to charge it to) read as a blocked rule; API answers map as usual.
const failure = computed<Failure | null>(() => {
	if (localError.value) return localError.value;
	const f = send.failure.value;
	if (!f) return null;
	return f;
});
const state = computed<ScreenState>(() => {
	if (sentName.value) return "success";
	if (queued.value) return "offline";
	if (failure.value) return failure.value.state;
	if (!online.value) return "offline";
	return "default";
});
const buttonLabel = computed(() => {
	if (sentName.value) return "Next: back to my work";
	return !online.value ? "Queue send" : "Send for approval";
});
const canSend = computed(() => !send.pending.value && (online.value || flags.offlineQueue) && !queued.value);
const currency = computed(() => company.value?.currency ?? "CAD");
</script>

<template>
	<JobPage
		:title="flags.receiptReading ? 'Check what we read' : 'Receipt details'"
		:state="state"
		:failure="failure"
	>
		<template #status>
			<MStatusChip v-if="state === 'success'" tone="success" label="Done" />
			<MStatusChip v-else-if="state === 'blocked'" tone="danger" label="Blocked" />
			<MStatusChip v-else-if="flags.receiptReading" tone="info" label="Draft from photo" />
		</template>
		<template #banner>
			<NextStepBar
				v-if="sentName"
				:message="`Sent ${sentAt ? formatDateTime(sentAt) : ''}. You will be paid in the next expense run.`"
			/>
			<p v-else-if="flags.receiptReading" class="text-label text-muted">
				Photo taken {{ formatDateTime(photoTaken) }}
			</p>
		</template>

		<MCard>
			<MField v-slot="f" label="Merchant" :error="fieldError('merchant')" required>
				<MInput v-model="form.merchant" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
				<MConfidence v-if="flags.receiptReading" :value="98" />
			</MField>
			<MField v-slot="f" label="Total incl. HST" :error="fieldError('total')" required>
				<MInput
					v-model="form.total"
					kind="amount"
					:currency="currency"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
				/>
				<MConfidence v-if="flags.receiptReading" :value="97" />
			</MField>
			<MField v-slot="f" label="HST" :error="fieldError('hst')">
				<MInput
					v-model="form.hst"
					kind="amount"
					:currency="currency"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
				/>
				<MConfidence v-if="flags.receiptReading" :value="78" />
			</MField>
			<MField v-slot="f" label="Project" :error="fieldError('projectId')">
				<MLinkField
					v-model="form.projectId"
					doctype="Project"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
				/>
			</MField>
		</MCard>
		<CustomFieldsCard :state="custom" :disabled="!!sentName" />

		<template #footer>
			<MButton v-if="!sentName" variant="primary" class="w-full" :disabled="!canSend" @click="onSend">{{
				buttonLabel
			}}</MButton>
			<MButton v-else variant="primary" class="w-full" to="/app/home">{{ buttonLabel }}</MButton>
		</template>
	</JobPage>
</template>
