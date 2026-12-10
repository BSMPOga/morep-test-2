<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { MButton, MCard, MDateInput, MField, MInput, MLinkField, MStatusChip } from "../../components/morep";
import { useAction, type Failure } from "../../layouts/states";
import { statusLine } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { materialRequestSchema } from "../../shared/manufacturing";
import { can } from "../../modules/access/access";
import { sendPurchaseRequest } from "./buying.api";

// P2P.1.1 and PHONE.3.1: ask to buy something. The request is a submitted Material Request for purchase. The
// approval step and the budget check are held back (CAP-05, CAP-10: flag requestApproval).
const form = reactive({
	scheduleDate: "",
	// "Deliver to" (P2P.1.1): the warehouse the goods go to; stock items need one.
	setWarehouseId: "",
	items: [{ itemId: "", qty: "1" }] as { itemId: string; qty: string }[],
});
const client = ref<Failure | null>(null);
const body = computed(() => ({
	materialRequestType: "Purchase",
	transactionDate: new Date().toISOString().slice(0, 10),
	scheduleDate: form.scheduleDate || null,
	setWarehouseId: form.setWarehouseId || null,
	items: form.items.map((r) => ({ itemId: r.itemId, qty: r.qty })),
}));
const send = useAction(async () => sendPurchaseRequest(body.value));
const sent = ref("");
async function submit() {
	const result = materialRequestSchema.safeParse(body.value);
	if (!result.success) {
		client.value = {
			state: "validation",
			message: "Check the highlighted fields.",
			fieldErrors: result.error.issues.map((i) => ({
				field: i.path.filter((p) => typeof p === "string").join("."),
				message: i.message,
			})),
		};
		return;
	}
	client.value = null;
	const doc = await send.run();
	if (doc) sent.value = doc.name;
}
const failure = computed(() => send.failure.value ?? client.value);
const err = (field: string) => failure.value?.fieldErrors.find((e) => e.field.endsWith(field))?.message;
const state = computed(() => {
	if (!can("stock", "create")) return "denied" as const;
	if (sent.value) return "success" as const;
	const f = failure.value;
	return f && ["validation", "blocked", "error", "offline"].includes(f.state)
		? f.state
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
		<template #status
			><MStatusChip :tone="sent ? 'success' : 'neutral'" :label="sent ? 'Sent' : 'Not sent yet'"
		/></template>
		<template #actions>
			<MButton variant="primary" :disabled="!!sent" :loading="send.pending.value" @click="submit"
				>Send request</MButton
			>
		</template>
		<template #banner>
			<NextStepBar
				v-if="sent"
				:message="`Request ${sent} sent to purchasing.`"
				:next="{ label: 'My requests', to: '/app/home/my-requests' }"
			/>
			<p v-if="isOn('requestApproval')" class="text-label text-muted">
				Budget check and approver shown here.
			</p>
		</template>
		<MCard title="What do you need?">
			<div v-for="(row, i) in form.items" :key="i" class="flex flex-wrap items-end gap-4 py-2">
				<div class="min-w-0 flex-1">
					<MField v-slot="f" label="Item" :error="err('itemId')">
						<MLinkField
							v-model="row.itemId"
							doctype="Item"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</div>
				<div class="w-32">
					<MField v-slot="f" label="Quantity" :error="err('qty')">
						<MInput
							v-model="row.qty"
							kind="quantity"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</div>
				<MButton v-if="form.items.length > 1" variant="tertiary" @click="form.items.splice(i, 1)"
					>Remove</MButton
				>
			</div>
			<p v-if="err('items')" class="text-label text-danger">{{ err("items") }}</p>
			<MButton variant="tertiary" icon="plus" @click="form.items.push({ itemId: '', qty: '1' })"
				>Add another item</MButton
			>
			<MField v-slot="f" label="Needed by" :error="err('scheduleDate')">
				<MDateInput
					v-model="form.scheduleDate"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
				/>
			</MField>
			<MField v-slot="f" label="Deliver to" :error="err('setWarehouseId')">
				<MLinkField
					v-model="form.setWarehouseId"
					doctype="Warehouse"
					:id="f.id"
					:described-by="f.describedBy"
					:invalid="f.invalid"
				/>
			</MField>
		</MCard>
	</JobPage>
</template>
