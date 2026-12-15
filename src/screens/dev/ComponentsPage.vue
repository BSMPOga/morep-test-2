<script setup lang="ts">
import { ref } from "vue";
import {
	ICON_NAMES,
	MAnnotationPanel,
	MApprovalPanel,
	MBanner,
	MBottomSheet,
	MBulkActionBar,
	MButton,
	MCard,
	MCheckbox,
	MCombobox,
	MConfidence,
	MDateInput,
	MDialog,
	MDocumentChain,
	MEmptyState,
	MErrorWithReference,
	MField,
	MIcon,
	MInboxCard,
	MInput,
	MKeyValue,
	MMetricTile,
	MMoreDetails,
	MPageHeader,
	MSelect,
	MSkeleton,
	MStateView,
	MStatusChip,
	MTable,
	MLinesTable,
	MScanPanel,
	MTextarea,
	MTimeline,
	showToast,
} from "../../components/morep";

// /app/dev/components: every Morep component in its states, for review against Figma page 03 and for tests.
const dialog = ref(false);
const sheet = ref(false);
const text = ref("Portland cement 40 kg");
const amount = ref("9393.01");
const date = ref("2026-12-11");
const choice = ref("");
const combo = ref("");
const comboQuery = ref("");
const checked = ref(true);
const lines = ref([
	{ item: "Portland cement 40 kg", qty: "120", rate: "9.40" },
	{ item: "Rebar 12 mm", qty: "", rate: "14.10" },
]);
const lineColumns = [
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Quantity", kind: "quantity" as const, width: "w-36" },
	{ key: "rate", label: "Rate", kind: "amount" as const, width: "w-36" },
];
const scanned = ref("");
const selected = ref<unknown[]>(["PO-2026-00142"]);
const rows = [
	{ id: "PO-2026-00142", supplier: "Lakeshore Building Supply", total: "CA$9,393.01", status: "To receive" },
	{
		id: "PO-2026-00143",
		supplier: "Great Lakes Fasteners",
		total: "CA$31,500.00",
		status: "Waiting on Claire",
	},
	{
		id: "PO-2026-00144",
		supplier: "Northwind Rentals — a very long supplier name that truncates",
		total: "CA$812.40",
		status: "Draft",
	},
];
const columns = [
	{ key: "id", label: "Number", kind: "code" as const, width: "w-40" },
	{ key: "supplier", label: "Supplier" },
	{ key: "total", label: "Total", kind: "number" as const, width: "w-36" },
	{ key: "status", label: "Status", kind: "status" as const, width: "w-48" },
];
const comboOptions = [
	{ id: "1", name: "Lakeshore Building Supply", description: "Toronto" },
	{ id: "2", name: "Great Lakes Fasteners", description: "Hamilton" },
];
</script>

<template>
	<div class="mx-auto flex w-full max-w-content flex-col gap-8 p-8" data-page="components">
		<MPageHeader
			title="Components"
			subtitle="Morep component library · Figma page 03"
			status-line="Draft · Sophie · 11 Dec 2026, 09:05"
			:chain="[
				{ job: 'Request', number: 'MR-2026-00412', state: 'done' },
				{ job: 'Order', number: 'PO-2026-00142', state: 'current' },
				{ job: 'Receipt', state: 'next' },
				{ job: 'Invoice', state: 'next' },
			]"
		>
			<template #status><MStatusChip label="Draft" /></template>
			<template #actions>
				<MButton variant="secondary">Save draft</MButton>
				<MButton variant="primary">Send to supplier</MButton>
			</template>
		</MPageHeader>

		<MCard title="Button (3:66, 3:99)">
			<div class="flex flex-wrap items-center gap-4">
				<MButton variant="primary">Primary</MButton>
				<MButton variant="secondary">Secondary</MButton>
				<MButton variant="tertiary">Tertiary</MButton>
				<MButton variant="destructive">Destructive</MButton>
				<MButton variant="primary" disabled>Disabled</MButton>
				<MButton variant="primary" loading>Saving</MButton>
				<MButton icon="plus" variant="secondary">With icon</MButton>
				<MButton variant="primary" size="touch" icon="scan">Touch 48</MButton>
			</div>
		</MCard>

		<MCard title="Status chip (3:129)">
			<div class="flex flex-wrap gap-2">
				<MStatusChip label="Draft" />
				<MStatusChip tone="info" label="To receive" />
				<MStatusChip tone="success" label="Paid" />
				<MStatusChip tone="warning" label="Over tolerance" />
				<MStatusChip tone="danger" label="Blocked" />
				<MStatusChip tone="waiting" label="Waiting on Claire" />
			</div>
		</MCard>

		<MCard title="Banner (4:297)">
			<div class="flex flex-col gap-2">
				<MBanner type="info" message="Prices come from the agreement AGR-2026-0004." />
				<MBanner type="warning" message="Lakeshore cement is 0.9% over the order price (tolerance 0.5%)." />
				<MBanner
					type="blocked"
					message="This supplier's bank change is waiting on Claire. Payment is held."
					reference="MRP-PAY-014"
				>
					<template #actions><MButton variant="secondary">Ask Claire</MButton></template>
				</MBanner>
				<MBanner type="success" message="Order PO-2026-00142 sent to Lakeshore." />
			</div>
		</MCard>

		<MCard title="Field (4:269)">
			<div class="grid grid-cols-1 gap-4 md:grid-cols-3">
				<MField v-slot="f" label="Item" help="As the supplier names it">
					<MInput :id="f.id" v-model="text" :described-by="f.describedBy" />
				</MField>
				<MField v-slot="f" label="Amount" required>
					<MInput :id="f.id" v-model="amount" kind="amount" currency="CA$" :described-by="f.describedBy" />
				</MField>
				<MField v-slot="f" label="Quantity" error="Enter more than 0. You asked for 0 bags.">
					<MInput
						:id="f.id"
						model-value="0"
						kind="quantity"
						unit="bags"
						:invalid="f.invalid"
						:described-by="f.describedBy"
					/>
				</MField>
				<MField v-slot="f" label="Needed by">
					<MDateInput :id="f.id" v-model="date" :described-by="f.describedBy" />
				</MField>
				<MField v-slot="f" label="Warehouse">
					<MSelect
						:id="f.id"
						v-model="choice"
						placeholder="Choose a warehouse"
						:options="[
							{ value: 'main', label: 'Main — Toronto' },
							{ value: 'vaughan', label: 'Vaughan site' },
						]"
					/>
				</MField>
				<MField v-slot="f" label="Supplier">
					<MCombobox
						:id="f.id"
						v-model="combo"
						v-model:query="comboQuery"
						:options="comboOptions"
						placeholder="Search suppliers"
					/>
				</MField>
				<MField v-slot="f" label="Currency" disabled help="Set by the supplier">
					<MInput :id="f.id" model-value="CAD" disabled />
				</MField>
				<MField v-slot="f" label="Note to supplier">
					<MTextarea :id="f.id" :rows="2" placeholder="Deliver to Gate 2" />
				</MField>
				<div class="flex items-end"><MCheckbox v-model="checked" label="Send a copy to me" /></div>
			</div>
		</MCard>

		<MCard title="Table cell (6:318)">
			<MTable
				v-model:selected="selected"
				:columns="columns"
				:rows="rows"
				selectable
				caption="Purchase orders"
				highlight="PO-2026-00143"
			>
				<template #cell-status="{ row }">
					<MStatusChip
						:label="row.status"
						:tone="row.status === 'Draft' ? 'neutral' : row.status.startsWith('Waiting') ? 'waiting' : 'info'"
					/>
				</template>
			</MTable>
			<MBulkActionBar :count="selected.length" noun="orders">
				<MButton variant="secondary">Export</MButton>
			</MBulkActionBar>
			<MTable :columns="columns" :rows="[]" loading caption="Loading" />
		</MCard>

		<MCard title="Lines table (editable document lines)">
			<MLinesTable
				v-model="lines"
				caption="Order lines"
				:columns="lineColumns"
				currency="CAD"
				:errors="{ 'items.1.qty': 'Quantity is required' }"
				:new-line="() => ({ item: '', qty: '', rate: '' })"
			/>
		</MCard>

		<MCard title="Scanner panel (PHONE.1.1)">
			<div class="max-w-sm">
				<MScanPanel
					prompt="Point the camera at the PO barcode"
					type-label="Type the PO number"
					@scan="scanned = $event"
				/>
				<p v-if="scanned" class="mt-2 text-label text-muted">Read: {{ scanned }}</p>
			</div>
		</MCard>

		<div class="grid grid-cols-1 gap-4 md:grid-cols-3">
			<MMetricTile
				label="Invoices to process"
				value="7"
				change="2 need you"
				definition="Supplier invoices received, not booked."
				refresh="Updated 09:40"
				to="/app/finance/supplier-invoices"
				link-label="Open documents"
			/>
			<MMetricTile label="Bank lines to match" loading />
			<MInboxCard
				kind="Purchase request · MR-2026-00412"
				amount="CA$5,650.00"
				title="120 bags Portland cement for Vaughan site"
				meta="Raised by Aisha · 7 Dec 2026, 08:14"
				budget="Budget left after this: CA$14,350.00 of CA$20,000.00"
			>
				<template #actions
					><MButton variant="secondary">Approve</MButton
					><MButton variant="tertiary">Reject</MButton></template
				>
			</MInboxCard>
		</div>

		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<MCard title="Timeline step (6:384)">
				<MTimeline
					label="Approval"
					:steps="[
						{ state: 'done', text: 'Raised by Aisha · 7 Dec 2026, 08:14' },
						{ state: 'current', text: 'Raj approves (limit CA$10,000.00)' },
						{ state: 'waiting', text: 'Waiting on Claire' },
						{ state: 'blocked', text: 'Blocked: budget exceeded' },
						{ state: 'upcoming', text: 'Order is made' },
					]"
				/>
			</MCard>
			<MCard title="Document chain node (6:404)">
				<MDocumentChain
					:nodes="[
						{ job: 'Request', number: 'MR-2026-00412', state: 'done' },
						{ job: 'Order', number: 'PO-2026-00142', state: 'current' },
						{ job: 'Receipt', state: 'next' },
					]"
				/>
				<MKeyValue
					:items="[
						{ label: 'Supplier', value: 'Lakeshore Building Supply' },
						{ label: 'Total', value: 'CA$9,393.01' },
					]"
				/>
				<MMoreDetails><p class="text-body text-ink">Payment terms, incoterms and the buyer.</p></MMoreDetails>
				<MConfidence :value="0.86" />
			</MCard>
			<MApprovalPanel
				limit="CA$10,000.00"
				budget-after="CA$14,350.00 of CA$20,000.00"
				other-approvers="Claire"
			/>
			<MAnnotationPanel
				title="Build notes"
				:notes="[{ label: 'Rule', text: 'One Primary per screen, top right (D-11).' }]"
			/>
		</div>

		<MCard title="States">
			<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<MStateView state="loading" />
				<MStateView
					state="empty"
					empty-title="No orders yet"
					empty-reason="Orders appear here when a request is approved."
				/>
				<MStateView state="denied" denied-what="Supplier bank details" />
				<MStateView state="unavailable" unavailable-what="The approvals inbox" />
				<MErrorWithReference
					message="The order could not be sent."
					saved="Your draft is saved."
					reference="MRP-7F3A-0091"
				/>
				<MEmptyState title="Nothing waits on you" reason="New approvals show here." />
				<MSkeleton class="h-8 w-48" />
			</div>
		</MCard>

		<MCard title="Overlays (Dialog 21:333, Toast 21:348, Bottom sheet 21:508)">
			<div class="flex flex-wrap gap-4">
				<MButton variant="secondary" @click="dialog = true">Open dialog</MButton>
				<MButton variant="secondary" @click="showToast('Order sent to Lakeshore.', { undo: () => undefined })"
					>Show toast</MButton
				>
				<MButton variant="secondary" @click="sheet = true">Open bottom sheet</MButton>
			</div>
			<MDialog
				v-model:open="dialog"
				title="Cancel order PO-2026-00142?"
				description="The supplier is told the order is cancelled. Nothing was received, so stock and the ledger do not change."
			>
				<template #actions>
					<MButton variant="secondary" @click="dialog = false">Keep order</MButton>
					<MButton variant="destructive" @click="dialog = false">Cancel order</MButton>
				</template>
			</MDialog>
			<MBottomSheet v-model:open="sheet" title="New request"
				><p class="text-body text-ink">Ask to buy something</p></MBottomSheet
			>
		</MCard>

		<MCard title="Icons (45)">
			<ul class="grid grid-cols-5 gap-4 md:grid-cols-9">
				<li
					v-for="name in ICON_NAMES"
					:key="name"
					class="flex flex-col items-center gap-1 text-caption text-muted"
				>
					<MIcon :name="name" :size="24" class="text-ink" />{{ name }}
				</li>
			</ul>
		</MCard>
	</div>
</template>
