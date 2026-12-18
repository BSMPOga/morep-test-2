<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad, type Failure } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MCard from "../../components/morep/MCard.vue";
import MDialog from "../../components/morep/MDialog.vue";
import MStateView from "../../components/morep/MStateView.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import AppAttachments from "../../components/ui/AppAttachments.vue";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import PrintPreview from "../../components/ui/PrintPreview.vue";
import { can } from "../../modules/access/access";
import {
	amendDocument,
	cancelDocument,
	saveDraft,
	submitDocument,
} from "../../modules/documents/documents.api";
import AppTransactionForm from "../../modules/transactions/AppTransactionForm.vue";
import { TRANSACTION_FORMS } from "../../modules/transactions/forms";
import { bomSchema } from "../../shared/manufacturing";
import { company } from "../../shell/me";
import { formatDate, formatMoney } from "../../shared/format";
import { createBom, loadBom, type BomView } from "./manufacturing.api";

const route = useRoute();
const router = useRouter();
const name = computed(() =>
	typeof route.params.id === "string"
		? route.params.id
		: typeof route.query.bom === "string"
			? route.query.bom
			: "",
);
const currency = computed(() => company.value?.currency);
const draft = ref<Record<string, unknown>>(TRANSACTION_FORMS.BOM.defaults());
const message = ref("");
const clientErrors = ref<Record<string, string>>({});
const validationFailure = ref<Failure | null>(null);

const {
	data,
	state: loadState,
	failure: loadFailure,
	reload,
} = useLoad<BomView | null>(
	async () => {
		if (!name.value) return null;
		const bom = await loadBom(name.value);
		draft.value = { ...TRANSACTION_FORMS.BOM.defaults(), ...bom.doc.payload };
		custom.load(bom.doc.payload);
		return bom;
	},
	(bom) => bom === null && Boolean(name.value),
);
onMounted(reload);
watch(
	() => `${route.path}:${name.value}`,
	() => {
		if (name.value) {
			void reload();
			return;
		}
		data.value = null;
		loadFailure.value = null;
		draft.value = TRANSACTION_FORMS.BOM.defaults();
		message.value = "";
	},
);
watch(
	draft,
	() => {
		clientErrors.value = {};
		validationFailure.value = null;
	},
	{ deep: true },
);

// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("BOM");
function validatedDraft() {
	const rows = (key: string) =>
		Array.isArray(draft.value[key]) ? (draft.value[key] as Record<string, unknown>[]) : [];
	const items = rows("items").filter((row) => row.itemId);
	const operations = rows("operations").filter((row) => row.operationId);
	const scrapItems = rows("scrapItems").filter((row) => row.itemId);
	const result = bomSchema.safeParse({
		...draft.value,
		withOperations: operations.length > 0,
		items,
		operations,
		scrapItems,
	});
	clientErrors.value = {};
	validationFailure.value = null;
	if (!result.success) {
		const fieldErrors = result.error.issues.map((issue) => ({
			field: issue.path.join("."),
			message: issue.message,
		}));
		clientErrors.value = Object.fromEntries(fieldErrors.map(({ field, message: error }) => [field, error]));
		validationFailure.value = {
			state: "validation",
			message: "Check the highlighted fields.",
			fieldErrors,
		};
		return null;
	}
	return { ...result.data, custom: custom.body() };
}

const saveDraftAction = useAction(async () => {
	const payload = validatedDraft();
	if (!payload) return;
	await saveDraft("BOM", name.value, payload);
	message.value = "Draft saved.";
	await reload();
});

const activate = useAction(async () => {
	const payload = validatedDraft();
	if (!payload) return;
	const doc = name.value ? await saveDraft("BOM", name.value, payload) : await createBom(payload);
	const submitted = name.value ? await submitDocument("BOM", doc.name) : doc;
	await router.replace({
		path: `/app/production/boms/${encodeURIComponent(submitted.name)}`,
		query: { made: "1" },
	});
});

const correcting = ref(false);
const correct = useAction(async () => {
	await cancelDocument("BOM", name.value);
	const next = await amendDocument("BOM", name.value);
	correcting.value = false;
	await router.push(`/app/production/boms/${encodeURIComponent(next.name)}`);
});

const active = computed(() => data.value?.doc.docstatus === 1);
const editableDraft = computed(() => data.value?.doc.docstatus === 0);
const made = computed(() => route.query.made === "1");
const fieldErrors = computed(() => ({
	...clientErrors.value,
	...Object.fromEntries(
		[saveDraftAction.failure.value, activate.failure.value, correct.failure.value]
			.flatMap((failure) => failure?.fieldErrors ?? [])
			.map(({ field, message: error }) => [field, error]),
	),
}));
const failure = computed(
	() =>
		saveDraftAction.failure.value ??
		activate.failure.value ??
		correct.failure.value ??
		validationFailure.value ??
		loadFailure.value,
);
const screenState = computed(() => {
	if (failure.value) return failure.value.state;
	if (name.value) return loadState.value;
	return "default";
});
</script>

<template>
	<JobPage
		:title="data ? `BOM for ${data.item}` : name ? 'Bill of materials' : 'Define how a product is made'"
		:status-line="
			data
				? `${data.name} · cost ${formatMoney(data.totalCost, currency)} per ${data.item} (updated ${formatDate(data.updated)})`
				: undefined
		"
		:state="screenState"
		:failure="failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip
				v-if="data"
				tone="success"
				:label="data.status === 'Default' ? 'Default, active' : data.status"
			/>
		</template>
		<template #actions>
			<MButton variant="tertiary" to="/app/production/boms">Bills of materials</MButton>
			<MButton
				v-if="data && active"
				variant="primary"
				:disabled="!can('manufacturing', 'cancel')"
				@click="correcting = true"
				>Correct (new version)</MButton
			>
			<MButton
				v-if="!name"
				variant="primary"
				:disabled="!can('manufacturing', 'submit')"
				:loading="activate.pending.value"
				@click="activate.run()"
				>Save and activate BOM</MButton
			>
			<template v-else-if="editableDraft">
				<MButton
					variant="secondary"
					:disabled="!can('manufacturing', 'write')"
					:loading="saveDraftAction.pending.value"
					@click="saveDraftAction.run()"
					>Save draft</MButton
				>
				<MButton
					variant="primary"
					:disabled="!can('manufacturing', 'submit')"
					:loading="activate.pending.value"
					@click="activate.run()"
					>Save and activate BOM</MButton
				>
			</template>
		</template>

		<template #banner><MBanner v-if="message" type="success" :message="message" /></template>

		<NextStepBar
			v-if="made && data"
			:message="`${data.name} is active. Work orders for ${data.item} use it from now on.`"
			:next="{ label: 'Plan what to make', to: '/app/production/plans' }"
		/>

		<MStateView v-if="name && loadState === 'empty'" state="empty" empty-title="BOM not found" />

		<AppTransactionForm
			v-if="!name || data"
			v-model="draft"
			doctype="BOM"
			:disabled="Boolean(name && (!editableDraft || !can('manufacturing', 'write')))"
			:field-errors="fieldErrors"
		/>

		<template v-if="data">
			<MCard title="Print"><PrintPreview doctype="BOM" :name="data.name" /></MCard>
			<MCard><AppAttachments doctype="BOM" :doc-name="data.name" /></MCard>
			<MCard><AppAuditLog doctype="BOM" :doc-name="data.name" /></MCard>
		</template>

		<MDialog
			v-model:open="correcting"
			title="Correct this BOM?"
			description="This version is cancelled and a new draft is made for you to change. Work orders and other BOMs that use it block the cancel."
		>
			<template #actions>
				<MButton @click="correcting = false">Keep this version</MButton>
				<MButton variant="destructive" :loading="correct.pending.value" @click="correct.run()"
					>Cancel and make a new version</MButton
				>
			</template>
		</MDialog>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
