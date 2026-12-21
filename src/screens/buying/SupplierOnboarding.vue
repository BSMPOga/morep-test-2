<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MBanner,
	MButton,
	MCard,
	MCheckbox,
	MDateInput,
	MField,
	MInput,
	MLinkField,
	MSelect,
	MStatusChip,
	showToast,
} from "../../components/morep";
import { can } from "../../modules/access/access";
import { createMaster } from "../../modules/masters/masters.api";
import { blank, masterFor, toBody } from "../../modules/masters/definitions";
import type { Field } from "../../modules/masters/definitions";
import { ApiError } from "../../api/client";

const router = useRouter();
const definition = masterFor("Supplier")!;
const fields = definition.fields;
const values = reactive({
	...blank(fields),
	supplierName: "",
	supplierType: "Company",
	supplierGroupId: "",
	country: "",
	disabled: false,
	defaultCurrency: "",
	defaultPriceListId: "",
	taxId: "",
	paymentTermsTemplateId: "",
	email: "",
	phone: "",
	payableAccountId: "",
	onHold: false,
	holdType: "",
	releaseDate: "",
});
const busy = ref(false);
const error = ref("");
const canCreate = computed(() => can("buying", "create"));

function field(key: string): Field {
	const found = fields.find((item) => item.key === key);
	if (!found) throw new Error(`Missing Supplier field: ${key}`);
	return found;
}
function options(key: string) {
	return (field(key).options ?? []).map((value) => ({ value, label: value }));
}

async function save() {
	busy.value = true;
	error.value = "";
	try {
		const supplier = await createMaster("Supplier", {
			...toBody(fields, values, true),
			custom: custom.body(),
		});
		showToast(`Supplier ${supplier.name} created.`);
		await router.push("/app/buying/suppliers");
	} catch (cause) {
		error.value = cause instanceof ApiError ? cause.message : "Could not save supplier. Try again.";
	} finally {
		busy.value = false;
	}
}
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Supplier");
</script>

<template>
	<JobPage title="Onboard supplier" status-line="Create a supplier record">
		<template #status><MStatusChip tone="neutral" label="Not saved" /></template>
		<template #actions>
			<MButton variant="secondary" to="/app/buying/suppliers">Cancel</MButton>
			<MButton variant="primary" :disabled="!canCreate" :loading="busy" @click="save">Save supplier</MButton>
		</template>
		<template #banner>
			<MBanner v-if="error" type="blocked" :message="error" />
		</template>

		<MCard title="Supplier details">
			<div class="flex flex-wrap items-start gap-4">
				<MField v-slot="f" label="Supplier name" required class="w-full md:w-80">
					<MInput v-model="values.supplierName" :id="f.id" :described-by="f.describedBy" />
				</MField>
				<MField v-slot="f" label="Supplier type" class="w-full md:w-48">
					<MSelect v-model="values.supplierType" :id="f.id" :options="options('supplierType')" />
				</MField>
				<MField v-slot="f" label="Supplier group" class="w-full md:w-64">
					<MLinkField
						v-model="values.supplierGroupId"
						doctype="Supplier Group"
						:pick="field('supplierGroupId').pick"
						:id="f.id"
					/>
				</MField>
				<div class="hidden w-full md:block" />
				<MField v-slot="f" label="Country" class="w-full md:w-86">
					<MSelect
						v-model="values.country"
						:id="f.id"
						:options="options('country')"
						placeholder="Choose a country"
					/>
				</MField>
				<div class="flex h-control w-full items-center md:mt-6 md:w-auto">
					<MCheckbox v-model="values.disabled" label="Disabled" />
				</div>
			</div>
		</MCard>

		<MCard title="Defaults">
			<div class="flex flex-wrap items-start gap-4">
				<MField v-slot="f" label="Billing currency" class="w-full md:w-48">
					<MSelect
						v-model="values.defaultCurrency"
						:id="f.id"
						:options="options('defaultCurrency')"
						placeholder="Choose a currency"
					/>
				</MField>
				<MField v-slot="f" label="Default price list" class="w-full md:w-64">
					<MLinkField
						v-model="values.defaultPriceListId"
						doctype="Price List"
						:pick="field('defaultPriceListId').pick"
						:id="f.id"
					/>
				</MField>
				<MField v-slot="f" label="Tax ID" class="w-full md:w-48">
					<MInput v-model="values.taxId" :id="f.id" />
				</MField>
				<MField v-slot="f" label="Default payment terms template" class="w-full md:min-w-64 md:flex-1">
					<MLinkField
						v-model="values.paymentTermsTemplateId"
						doctype="Payment Terms Template"
						:pick="field('paymentTermsTemplateId').pick"
						:id="f.id"
					/>
				</MField>
			</div>
		</MCard>

		<MCard title="Contact">
			<div class="flex flex-wrap items-start gap-4">
				<MField v-slot="f" label="Email" class="w-full md:w-64">
					<MInput v-model="values.email" kind="email" :id="f.id" />
				</MField>
				<MField v-slot="f" label="Phone" class="w-full md:w-48">
					<MInput v-model="values.phone" :id="f.id" />
				</MField>
			</div>
		</MCard>

		<MCard title="Accounting">
			<div class="flex flex-wrap items-start gap-4">
				<MField v-slot="f" label="Payable account" class="w-full md:w-64">
					<MLinkField
						v-model="values.payableAccountId"
						doctype="Account"
						:pick="field('payableAccountId').pick"
						:id="f.id"
					/>
				</MField>
			</div>
		</MCard>

		<MCard title="Hold">
			<div class="flex flex-wrap items-start gap-4">
				<div class="flex h-control w-full items-center md:w-36">
					<MCheckbox v-model="values.onHold" label="Block supplier" />
				</div>
				<MField v-slot="f" label="Hold type" class="w-full md:w-56">
					<MSelect
						v-model="values.holdType"
						:id="f.id"
						:options="options('holdType')"
						placeholder="Choose a hold type"
					/>
				</MField>
				<MField v-slot="f" label="Release date" class="w-full md:w-40">
					<MDateInput v-model="values.releaseDate" :id="f.id" />
				</MField>
			</div>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
