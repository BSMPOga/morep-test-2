<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import CustomFieldsCard from "../../components/ui/CustomFieldsCard.vue";
import { useCustomFields } from "../../modules/customization/useCustomFields";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MDateInput, MField, MInput, MLinkField, MStatusChip } from "../../components/morep";
import { useAction, type Failure } from "../../layouts/states";
import { statusLine } from "../../shared/format";
import { materialRequestSchema } from "../../shared/manufacturing";
import { can } from "../../modules/access/access";
import { sendPurchaseRequest } from "./buying.api";

// Material Requests can be submitted; approval and budget checks need APIs that are not available yet.
const form = reactive({
	scheduleDate: "",
	setWarehouseId: "",
	items: [{ itemId: "", qty: "1" }] as { itemId: string; qty: string }[],
});
const client = ref<Failure | null>(null);
const body = computed(() => ({
	materialRequestType: "Purchase",
	transactionDate: new Date().toISOString().slice(0, 10),
	scheduleDate: form.scheduleDate || null,
	setWarehouseId: form.setWarehouseId || null,
	items: form.items.map((row) => ({ itemId: row.itemId, qty: row.qty })),
}));
// Custom fields (Customize Form): shown in their own card, saved as the body's custom.
const custom = useCustomFields("Material Request");
const send = useAction(async () => sendPurchaseRequest({ ...body.value, custom: custom.body() }));
const sent = ref("");

async function submit() {
	const result = materialRequestSchema.safeParse(body.value);
	if (!result.success) {
		client.value = {
			state: "validation",
			message: "Check the highlighted fields.",
			fieldErrors: result.error.issues.map((issue) => ({
				field: issue.path.filter((part) => typeof part === "string").join("."),
				message: issue.message,
			})),
		};
		return;
	}
	client.value = null;
	const doc = await send.run();
	if (doc) sent.value = doc.name;
}

const failure = computed(() => send.failure.value ?? client.value);
const err = (field: string) =>
	failure.value?.fieldErrors.find((error) => error.field.endsWith(field))?.message;
const state = computed(() => {
	if (!can("stock", "create")) return "denied" as const;
	if (sent.value) return "success" as const;
	const currentFailure = failure.value;
	return currentFailure && ["validation", "blocked", "error", "offline"].includes(currentFailure.state)
		? currentFailure.state
		: ("default" as const);
});
</script>

<template>
	<JobPage
		title="Ask to buy something"
		:status-line="statusLine(sent ? 'Sent' : 'Not sent yet')"
		:state="state"
		:failure="failure"
	>
		<template #status>
			<MStatusChip :tone="sent ? 'success' : 'neutral'" :label="sent ? 'Sent' : 'Not sent yet'" />
		</template>
		<template #actions>
			<MButton
				variant="primary"
				:disabled="!!sent || !can('stock', 'submit')"
				:loading="send.pending.value"
				@click="submit"
			>
				Send request
			</MButton>
		</template>
		<template #banner>
			<NextStepBar
				v-if="sent"
				:message="`Request ${sent} submitted to purchasing.`"
				:next="{ label: 'My requests', to: '/app/home/my-requests' }"
			/>
		</template>
		<MCard title="What do you need?">
			<div v-for="(row, index) in form.items" :key="index" class="flex flex-wrap items-end gap-4 py-2">
				<div class="min-w-0 flex-1">
					<MField required v-slot="field" label="Item" :error="err('itemId')">
						<MLinkField
							v-model="row.itemId"
							doctype="Item"
							:pick="(o) => !o.disabled && o.enabled !== false"
							:id="field.id"
							:described-by="field.describedBy"
							:invalid="field.invalid"
						/>
					</MField>
				</div>
				<div class="w-32">
					<MField required v-slot="field" label="Quantity" :error="err('qty')">
						<MInput
							v-model="row.qty"
							kind="quantity"
							:id="field.id"
							:described-by="field.describedBy"
							:invalid="field.invalid"
						/>
					</MField>
				</div>
				<MButton v-if="form.items.length > 1" variant="tertiary" @click="form.items.splice(index, 1)">
					Remove
				</MButton>
			</div>
			<p v-if="err('items')" class="text-label text-danger">{{ err("items") }}</p>
			<MButton variant="tertiary" icon="plus" @click="form.items.push({ itemId: '', qty: '1' })">
				Add another item
			</MButton>
			<MField required v-slot="field" label="Needed by" :error="err('scheduleDate')">
				<MDateInput
					v-model="form.scheduleDate"
					:id="field.id"
					:described-by="field.describedBy"
					:invalid="field.invalid"
				/>
			</MField>
			<MField v-slot="field" label="Deliver to" :error="err('setWarehouseId')">
				<MLinkField
					v-model="form.setWarehouseId"
					doctype="Warehouse"
					:pick="(o) => !o.isGroup && !o.disabled && o.enabled !== false"
					:id="field.id"
					:described-by="field.describedBy"
					:invalid="field.invalid"
				/>
			</MField>
		</MCard>
		<CustomFieldsCard :state="custom" />
	</JobPage>
</template>
