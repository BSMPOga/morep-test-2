<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MSelect from "../../components/morep/MSelect.vue";
import MLinkField from "../../components/morep/MLinkField.vue";
import MMoreDetails from "../../components/morep/MMoreDetails.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MBanner from "../../components/morep/MBanner.vue";
import { can } from "../../modules/access/access";
import { getCompany, updateCompany } from "../../modules/company/company.api";
import { currencyCodes } from "../../modules/masters/definitions";
import { flags } from "../../shared/flags";
import { companySchema } from "../../shared";
import { company as shellCompany } from "../../shell/me";

// SET.1.1 Set up a company. Real: the company's currency, tax number and contact details (GET/PUT /company).
// Held back (CAP-33, flag setupWizard): "Step n of 6" progress and the default tax templates, which the company
// record has no field for (api-gaps.md).
const { data, state, failure, reload } = useLoad(getCompany);
const form = ref({ currency: "", taxId: "", phone: "", email: "", website: "" });
const salesTax = ref("");
const purchaseTax = ref("");
const saved = ref(false);
const editable = computed(() => can("setup", "write"));
const save = useAction(async () => {
	const row = await updateCompany(companySchema.parse({ ...form.value }));
	shellCompany.value = row;
	data.value = row;
	return row;
});
async function submit() {
	saved.value = false;
	if (await save.run()) saved.value = true;
}
onMounted(async () => {
	await reload();
	const c = data.value as Record<string, string | null> | null;
	if (c)
		form.value = {
			currency: c.currency ?? "",
			taxId: c.taxId ?? "",
			phone: c.phone ?? "",
			email: c.email ?? "",
			website: c.website ?? "",
		};
});
const currencies = currencyCodes.map((code) => ({ value: code, label: code }));
const shown = computed(() =>
	state.value === "default" ? (save.failure.value?.state ?? "default") : state.value,
);
</script>

<template>
	<JobPage
		:title="data ? `Set up ${data.name}` : 'Company setup'"
		:subtitle="
			flags.setupWizard
				? 'Company · Chart of accounts · Taxes · Warehouses · Fiscal year · Defaults'
				: undefined
		"
		:state="shown"
		:failure="state === 'default' ? save.failure.value : failure"
		@retry="reload"
	>
		<template #status>
			<MStatusChip v-if="flags.setupWizard" tone="info" label="Step 3 of 6" />
		</template>
		<template #actions>
			<MButton variant="primary" :disabled="!editable || save.pending.value" @click="submit">
				{{ flags.setupWizard ? "Continue" : "Save" }}
			</MButton>
		</template>
		<MBanner v-if="saved" type="success" message="Company details saved." />
		<MCard :title="flags.setupWizard ? 'Taxes' : 'Company'">
			<div class="grid gap-4 md:grid-cols-3">
				<template v-if="flags.setupWizard">
					<MField v-slot="f" label="Sales tax template">
						<MLinkField
							v-model="salesTax"
							doctype="Sales Taxes and Charges Template"
							:pick="(o) => !o.disabled && o.enabled !== false"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
					<MField v-slot="f" label="Purchase tax template">
						<MLinkField
							v-model="purchaseTax"
							doctype="Purchase Taxes and Charges Template"
							:pick="(o) => !o.disabled && o.enabled !== false"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</template>
				<MField v-else v-slot="f" label="Currency" :error="save.fieldError('currency')">
					<MSelect
						v-model="form.currency"
						:options="currencies"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						:disabled="!editable"
					/>
				</MField>
				<MField v-slot="f" label="Tax number" :error="save.fieldError('taxId')">
					<MInput
						v-model="form.taxId"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
						:disabled="!editable"
					/>
				</MField>
			</div>
			<MMoreDetails>
				<div class="grid gap-4 md:grid-cols-3">
					<MField v-if="flags.setupWizard" v-slot="f" label="Currency" :error="save.fieldError('currency')">
						<MSelect
							v-model="form.currency"
							:options="currencies"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:disabled="!editable"
						/>
					</MField>
					<MField v-slot="f" label="Phone" :error="save.fieldError('phone')">
						<MInput
							v-model="form.phone"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:disabled="!editable"
						/>
					</MField>
					<MField v-slot="f" label="Email" :error="save.fieldError('email')">
						<MInput
							v-model="form.email"
							kind="email"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:disabled="!editable"
						/>
					</MField>
					<MField v-slot="f" label="Website" :error="save.fieldError('website')">
						<MInput
							v-model="form.website"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
							:disabled="!editable"
						/>
					</MField>
				</div>
			</MMoreDetails>
		</MCard>
	</JobPage>
</template>
