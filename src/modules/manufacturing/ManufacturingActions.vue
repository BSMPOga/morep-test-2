<script setup lang="ts">
import { recordLink } from "../../shell/links";
import ActButton from "../../components/ui/ActButton.vue";
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ApiError } from "../../api/client";
import { can } from "../access/access";
import { documentAction, makeFrom, type DocumentRow } from "../documents/documents.api";
import { doctypeFor } from "../documents/doctypes";
import { leaf } from "../buying/buying";
import AppLinkField from "../../components/ui/AppLinkField.vue";
import type { LinkDoctype } from "../masters/definitions";
import type { MasterOption } from "../masters/masters.api";

// A work order's Start (move materials to work in progress), Consume, Finish (manufacture), Stop, Resume and Close;
// a production plan's Make Work Orders and Make Material Request; a material request's Create Purchase Order, Stock
// Entry or Work Order; a subcontracting order's Send Materials and Receive; a blanket order's Sales or Purchase
// Order; a master production schedule's Production Plan. Where the new document needs a warehouse, it is picked here.
const props = defineProps<{ doc: DocumentRow; dirty: boolean }>();
const emit = defineEmits<{ changed: [doc: DocumentRow]; error: [message: string] }>();
const router = useRouter();
const route = useRoute();
const busy = ref(false);
// An action that needs a supplier or warehouse first: the picker shows in place of the buttons.
interface Choice {
	label: string;
	doctype: LinkDoctype;
	pick: (option: MasterOption) => boolean;
	go: (id: string) => Promise<void>;
}
const choice = ref<Choice | null>(null);
const chosen = ref("");
const choose = (next: Choice) => {
	chosen.value = "";
	choice.value = next;
};
const enabled = (option: MasterOption) => !option.disabled;

const payload = computed(() => props.doc.payload ?? {});
const number = (key: string) => Number(payload.value[key] ?? 0);
const status = computed(() => String(payload.value.status ?? ""));
const submitted = computed(() => props.doc.docstatus === 1);
const is = (doctype: string) => props.doc.doctype === doctype;

const show = computed(() => {
	const running =
		is("Work Order") && submitted.value && !["Stopped", "Completed", "Closed"].includes(status.value);
	const request = is("Material Request") && submitted.value && number("perOrdered") < 100;
	const type = payload.value.materialRequestType;
	return {
		start: running && number("materialTransferredForManufacturing") < number("qty") && can("stock", "create"),
		consume: running && number("materialTransferredForManufacturing") > 0 && can("stock", "create"),
		close:
			is("Work Order") &&
			submitted.value &&
			!["Completed", "Closed"].includes(status.value) &&
			can("manufacturing", "write"),
		finish: running && number("producedQty") < number("qty") && can("stock", "create"),
		stop: running && can("manufacturing", "write"),
		resume: is("Work Order") && status.value === "Stopped" && can("manufacturing", "write"),
		plan: is("Production Plan") && submitted.value && can("manufacturing", "create"),
		order:
			is("Material Request") &&
			submitted.value &&
			payload.value.materialRequestType === "Purchase" &&
			number("perOrdered") < 100 &&
			can("buying", "create"),
		// A purchase request already ordered (fully or in part): its orders are the next place to look.
		ordered:
			is("Material Request") &&
			submitted.value &&
			type === "Purchase" &&
			number("perOrdered") > 0 &&
			can("buying", "read"),
		transfer: request && type === "Material Transfer" && can("stock", "create"),
		issue: request && type === "Material Issue" && can("stock", "create"),
		workOrder: request && type === "Manufacture" && can("manufacturing", "create"),
		subcontract:
			is("Subcontracting Order") && submitted.value && !["Completed", "Closed"].includes(status.value),
		blanket:
			is("Blanket Order") &&
			submitted.value &&
			can(payload.value.blanketOrderType === "Selling" ? "selling" : "buying", "create"),
		schedule: is("Master Production Schedule") && submitted.value && can("manufacturing", "create"),
	};
});

const open = (doctype: string, name: string) => router.push(recordLink(doctype, name, route.path));

async function run(work: () => Promise<void>) {
	busy.value = true;
	try {
		await work();
	} catch (cause) {
		emit("error", cause instanceof ApiError ? cause.message : "Something went wrong. Try again.");
	} finally {
		busy.value = false;
	}
}

const make = (target: string, body: Record<string, unknown>) =>
	run(async () => {
		const made = await makeFrom(target, props.doc.doctype, props.doc.name, body);
		await open(target, made.name);
	});

const act = (action: string) =>
	run(async () => {
		const done = (await documentAction(props.doc.doctype, props.doc.name, action)) as DocumentRow & {
			result?: { workOrders?: string[]; materialRequest?: string };
		};
		if (done.result?.workOrders?.length) await open("Work Order", done.result.workOrders[0]);
		else if (done.result?.materialRequest) await open("Material Request", done.result.materialRequest);
		else emit("changed", done);
	});

const blanketTarget = computed(() =>
	payload.value.blanketOrderType === "Selling" ? "Sales Order" : "Purchase Order",
);
</script>

<template>
	<ActButton
		v-if="show.start"
		variant="solid"
		:loading="busy"
		@click="make('Stock Entry', { purpose: 'Material Transfer for Manufacture' })"
		>Start</ActButton
	>
	<ActButton
		v-if="show.finish"
		variant="solid"
		:loading="busy"
		@click="make('Stock Entry', { purpose: 'Manufacture' })"
		>Finish</ActButton
	>
	<ActButton
		v-if="show.consume"
		variant="subtle"
		:loading="busy"
		@click="make('Stock Entry', { purpose: 'Material Consumption for Manufacture' })"
		>Consume Material</ActButton
	>
	<ActButton v-if="show.stop" variant="subtle" :disabled="busy" @click="act('stop')">Stop</ActButton>
	<ActButton v-if="show.close" variant="subtle" :disabled="busy" @click="act('close')">Close</ActButton>
	<ActButton v-if="show.resume" variant="subtle" :disabled="busy" @click="act('resume')">Resume</ActButton>
	<template v-if="show.plan">
		<ActButton variant="subtle" :loading="busy" @click="act('make-work-orders')">Make Work Orders</ActButton>
		<ActButton variant="subtle" :loading="busy" @click="act('make-material-request')"
			>Make Material Request</ActButton
		>
	</template>
	<template v-if="choice">
		<AppLinkField
			v-model="chosen"
			:doctype="choice.doctype"
			:pick="choice.pick"
			:aria-label="choice.label"
			:placeholder="choice.label"
			class="w-56"
		/>
		<ActButton variant="subtle" :disabled="busy" @click="choice = null">Back</ActButton>
		<ActButton variant="solid" :loading="busy" :disabled="!chosen" @click="choice.go(chosen)"
			>Continue</ActButton
		>
	</template>
	<ActButton
		v-if="show.order && !choice"
		variant="solid"
		:loading="busy"
		@click="
			choose({
				label: 'Supplier',
				doctype: 'Supplier',
				pick: enabled,
				go: (supplierId) => make('Purchase Order', { supplierId }),
			})
		"
		>Create Purchase Order</ActButton
	>
	<ActButton
		v-if="show.transfer && !choice"
		variant="solid"
		:loading="busy"
		@click="
			choose({
				label: 'Source Warehouse',
				doctype: 'Warehouse',
				pick: leaf,
				go: (fromWarehouseId) => make('Stock Entry', { fromWarehouseId }),
			})
		"
		>Create Stock Entry</ActButton
	>
	<ActButton v-if="show.ordered" variant="subtle" @click="router.push('/app/buying/purchase-orders')"
		>View purchase orders</ActButton
	>
	<ActButton v-if="show.issue" variant="solid" :loading="busy" @click="make('Stock Entry', {})"
		>Create Stock Entry</ActButton
	>
	<ActButton v-if="show.workOrder" variant="solid" :loading="busy" @click="make('Work Order', {})"
		>Create Work Order</ActButton
	>
	<template v-if="show.subcontract">
		<ActButton variant="subtle" :loading="busy" @click="make('Stock Entry', {})">Send Materials</ActButton>
		<ActButton variant="solid" :loading="busy" @click="make('Subcontracting Receipt', {})"
			>Create Receipt</ActButton
		>
	</template>
	<ActButton
		v-if="show.blanket && !choice"
		variant="solid"
		:loading="busy"
		@click="
			choose({
				label: 'Warehouse',
				doctype: 'Warehouse',
				pick: leaf,
				go: (warehouseId) => make(blanketTarget, { warehouseId }),
			})
		"
		>Create {{ blanketTarget }}</ActButton
	>
	<ActButton v-if="show.schedule" variant="solid" :loading="busy" @click="make('Production Plan', {})"
		>Create Production Plan</ActButton
	>
</template>
