<script setup lang="ts">
import { computed, ref, watch } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MCheckbox,
	MDateInput,
	MField,
	MInput,
	MLinkField,
	MMoreDetails,
	MStatusChip,
} from "../../components/morep";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { formatDate } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { can } from "../../modules/access/access";
import {
	createDocument,
	getDocument,
	makeFrom,
	saveDraft,
	submitDocument,
} from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";
import { company, me } from "../../shell/me";
import { useAction, useLoad } from "../../layouts/states";
import { assetSchema } from "../../shared";
import { isoToday } from "./assets";

// FA.1.2 Register an asset from a purchase: start from a submitted purchase invoice with a fixed asset item, confirm
// the category, location, available-for-use date and cost, and register it. Registering submits the asset, which
// works out its depreciation schedule from the category (nothing is posted until depreciation is run).
// Held back (CAP-59, flag assetFinanceBooks): several finance books per asset.
const route = useRoute();
const router = useRouter();
// An asset not bought on a supplier invoice here (owned before Morep, a gift, a build): the full asset form, with
// every field and the custom fields, as classic.
const manual = useAction(async () => {
	const doc = await createDocument("Asset");
	await router.push(`/app/assets/${encodeURIComponent(doc.name)}`);
});
const currency = computed(() => company.value?.currency ?? "CAD");
const assetName = computed(() => String(route.query.asset ?? ""));

const invoiceId = ref("");
const form = ref({
	assetName: "",
	assetCategoryId: "",
	locationId: "",
	availableForUseDate: "",
	netPurchaseAmount: "",
	costCenterId: "",
	maintenanceRequired: false,
});
const invoiceName = ref("");
const registered = ref(false);

// The draft asset made from the invoice (or reopened from ?asset=).
const draft = useLoad(async () => {
	const doc = await getDocument("Asset", assetName.value);
	const p = doc.payload ?? {};
	form.value = {
		assetName: String(p.assetName ?? ""),
		assetCategoryId: String(p.assetCategoryId ?? ""),
		locationId: String(p.locationId ?? ""),
		availableForUseDate: String(p.availableForUseDate ?? ""),
		netPurchaseAmount: String(p.netPurchaseAmount ?? ""),
		costCenterId: String(p.costCenterId ?? ""),
		maintenanceRequired: Boolean(p.maintenanceRequired),
	};
	if (p.purchaseInvoiceId) {
		const [inv] = await optionsByIds("Purchase Invoice", [String(p.purchaseInvoiceId)]).catch(() => []);
		invoiceName.value = inv?.name ?? "";
	}
	registered.value = doc.docstatus === 1;
	return doc;
});
watch(
	assetName,
	(name) => {
		if (name) void draft.reload();
	},
	{ immediate: true },
);

const start = useAction(async () => {
	const [invoice] = await optionsByIds("Purchase Invoice", [invoiceId.value]);
	if (!invoice) throw new Error("Choose a supplier invoice");
	const made = await makeFrom("Asset", "Purchase Invoice", invoice.name);
	await router.replace({ query: { asset: made.name } });
});

// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Asset");
const register = useAction(async () => {
	const doc = draft.data.value!;
	const keys = Object.keys(assetSchema.shape);
	const body = Object.fromEntries(Object.entries(doc.payload ?? {}).filter(([k]) => keys.includes(k)));
	await saveDraft("Asset", doc.name, {
		...body,
		custom: custom.body(),
		assetName: form.value.assetName,
		assetCategoryId: form.value.assetCategoryId,
		locationId: form.value.locationId,
		availableForUseDate: form.value.availableForUseDate,
		netPurchaseAmount: form.value.netPurchaseAmount,
		costCenterId: form.value.costCenterId,
		maintenanceRequired: form.value.maintenanceRequired,
	});
	await submitDocument("Asset", doc.name);
	registered.value = true;
});

const picking = computed(() => !assetName.value);
const doc = computed(() => draft.data.value);
const failure = computed(
	() => register.failure.value ?? manual.failure.value ?? start.failure.value ?? draft.failure.value,
);
const state = computed(() => {
	if (register.failure.value) return register.failure.value.state;
	if (manual.failure.value) return manual.failure.value.state;
	if (start.failure.value) return start.failure.value.state;
	if (assetName.value && (draft.state.value === "loading" || draft.failure.value)) return draft.state.value;
	return "default" as const;
});
const title = computed(() =>
	picking.value
		? "Register an asset"
		: `Register ${form.value.assetName || "asset"}${invoiceName.value ? ` from ${invoiceName.value}` : ""}`,
);
const line = computed(() =>
	registered.value
		? `Registered · ${me.value?.name ?? ""} · ${formatDate(isoToday())}`
		: `Not sent yet · ${me.value?.name ?? ""} · ${formatDate(isoToday())}`,
);
const scheduleFrom = computed(() => {
	const d = form.value.availableForUseDate;
	return d ? `From ${formatDate(d).replace(/^\d+ /, "")}` : "";
});
const chain = computed<ChainNode[] | undefined>(() =>
	picking.value
		? undefined
		: [
				{ job: "Supplier invoice", number: invoiceName.value, state: "done" },
				{ job: "Asset", number: doc.value?.name, state: "current" },
				{ job: "Depreciation schedule", number: scheduleFrom.value, state: "next" },
			],
);
</script>

<template>
	<JobPage
		:title="title"
		:status-line="line"
		:chain="chain"
		:state="state"
		:failure="failure"
		@retry="assetName ? draft.reload() : start.run()"
	>
		<template #status>
			<MStatusChip v-if="registered" tone="success" label="Registered" />
			<MStatusChip v-else-if="!picking" tone="neutral" label="Not sent yet" />
		</template>
		<template #actions>
			<MButton
				v-if="picking"
				:loading="manual.pending.value"
				:disabled="!can('assets', 'create')"
				@click="manual.run()"
				>Register without an invoice</MButton
			>
			<MButton
				v-if="picking"
				variant="primary"
				:disabled="!invoiceId || start.pending.value || !can('assets', 'create')"
				@click="start.run()"
				>Continue</MButton
			>
			<MButton
				v-else-if="!registered"
				variant="primary"
				:disabled="register.pending.value || !can('assets', 'submit')"
				@click="register.run()"
				>Register and start depreciation</MButton
			>
			<MButton v-if="registered && doc" :to="`/app/assets/${encodeURIComponent(doc.name)}`"
				>Open asset</MButton
			>
		</template>
		<NextStepBar
			v-if="registered"
			message="Asset registered. Its depreciation schedule is worked out; nothing is posted until you run depreciation."
			:next="{ label: 'Post depreciation', to: '/app/assets/depreciation' }"
		/>
		<MCard v-if="picking" title="Supplier invoice">
			<div class="max-w-xl">
				<MField
					v-slot="f"
					label="Which supplier invoice bought it?"
					help="Only submitted invoices with a fixed asset item that is not yet registered can be used."
					required
				>
					<MLinkField
						v-model="invoiceId"
						doctype="Purchase Invoice"
						:pick="(o) => o.docstatus === 1"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
		</MCard>
		<MCard v-else-if="doc && !registered" title="Asset">
			<div class="grid gap-4 md:grid-cols-3">
				<MField required v-slot="f" label="Category" :error="register.fieldError('assetCategoryId')">
					<MLinkField
						v-model="form.assetCategoryId"
						doctype="Asset Category"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Location" required :error="register.fieldError('locationId')">
					<MLinkField
						v-model="form.locationId"
						doctype="Location"
						:pick="(o) => !o.isGroup"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField
					v-slot="f"
					label="Available for use"
					required
					:error="register.fieldError('availableForUseDate')"
				>
					<MDateInput
						v-model="form.availableForUseDate"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField v-slot="f" label="Cost" required :error="register.fieldError('netPurchaseAmount')">
					<MInput
						v-model="form.netPurchaseAmount"
						kind="amount"
						:currency="currency"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
			<MMoreDetails>
				<div class="grid gap-4 md:grid-cols-3">
					<MField required v-slot="f" label="Asset name" :error="register.fieldError('assetName')">
						<MInput v-model="form.assetName" :id="f.id" :described-by="f.describedBy" :invalid="f.invalid" />
					</MField>
					<MField v-slot="f" label="Cost centre" :error="register.fieldError('costCenterId')">
						<MLinkField
							v-model="form.costCenterId"
							doctype="Cost Center"
							:pick="(o) => !o.isGroup"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
					<div class="flex items-end">
						<MCheckbox v-model="form.maintenanceRequired" label="Maintenance required" />
					</div>
				</div>
				<p v-if="isOn('assetFinanceBooks')" class="mt-4 text-caption text-muted">
					Finance books: Accounting straight-line 5 years; Tax CCA 30% declining, half-year rule.
				</p>
			</MMoreDetails>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
