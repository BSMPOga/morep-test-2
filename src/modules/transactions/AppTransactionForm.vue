<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import MBanner from "../../components/morep/MBanner.vue";
import MCard from "../../components/morep/MCard.vue";
import MField from "../../components/morep/MField.vue";
import MLinesTable, { type LineColumn } from "../../components/morep/MLinesTable.vue";
import { blank, withLink, type Field } from "../masters/definitions";
import { itemDetails } from "../documents/documents.api";
import { getMaster } from "../masters/masters.api";
import { liveTotals } from "../buying/buying";
import { sum } from "../money/amounts";
import { company } from "../../shell/me";
import { toFailure, type Failure } from "../../layouts/states";
import { groupDigits } from "../../shared/format";
import { TRANSACTION_FORMS } from "./forms";
import {
	capitalizationTarget,
	loadCompositeDrafts,
	movementRow,
	repairInvoiceRow,
	type Fill,
} from "../assets/fills";
import AppTransactionField from "./AppTransactionField.vue";
import GetItemsFrom from "./GetItemsFrom.vue";
import { planRawMaterials } from "../../screens/manufacturing/manufacturing.api";

const props = defineProps<{
	doctype: string;
	disabled?: boolean;
	fieldErrors?: Record<string, string>;
}>();
const model = defineModel<Record<string, unknown>>({ default: () => ({}) });
const form = computed(() => TRANSACTION_FORMS[props.doctype]);
type Line = Record<string, unknown>;
const rows = (key: string) => (model.value[key] as Line[] | undefined) ?? [];
const update = (patch: Record<string, unknown>) => {
	const next = { ...model.value, ...patch };
	if (props.doctype === "Journal Entry" && "lines" in patch) {
		const lines = Array.isArray(next.lines) ? (next.lines as Line[]) : [];
		next.totalDebit = sum(lines.map((line) => String(line.debit ?? "")));
		next.totalCredit = sum(lines.map((line) => String(line.credit ?? "")));
	}
	model.value = next;
};

const sections = computed(() => {
	const grouped: { title?: string; fields: Field[] }[] = [];
	for (const field of form.value.header) {
		const last = grouped[grouped.length - 1];
		if (last && last.title === field.section) last.fields.push(field);
		else grouped.push({ title: field.section, fields: [field] });
	}
	return grouped;
});

const totals = computed(() => (form.value.priced ? liveTotals(model.value) : null));
const currency = computed(() =>
	String(model.value.currency ?? (props.doctype === "Journal Entry" ? company.value?.currency : "") ?? ""),
);
const money = (value: { toFixed(places: number): string } | undefined) => value?.toFixed(2) ?? "0.00";
const itemDetailsFailure = ref<Failure | null>(null);
// Worked out, not typed: a tax row's amount (unless its type is Actual) and a payment row's amount from its portion.
const computedCell = (table: string, key: string, line: Line) =>
	(table === "items" && key === "amount") ||
	(table === "taxes" && key === "taxAmount" && line.chargeType !== "Actual") ||
	(table === "paymentSchedule" && key === "paymentAmount" && Boolean(totals.value));
const validTaxIndex = (index: number) =>
	rows("taxes")
		.slice(0, index)
		.filter((tax) => tax.chargeType && tax.accountHeadId).length;
const display = (table: string, index: number, key: string) => {
	const t = totals.value;
	if (t && table === "items" && key === "amount") return money(t.items[index]?.amount);
	if (t && table === "taxes" && key === "taxAmount") return money(t.taxes[validTaxIndex(index)]?.taxAmount);
	return groupDigits(rows(table)[index]?.[key]);
};
// Each payment row's amount follows its invoice portion (%) of the grand total.
watch(
	() => [
		totals.value?.grandTotal?.toFixed(2),
		JSON.stringify(rows("paymentSchedule").map((row) => row.invoicePortion)),
	],
	() => {
		const t = totals.value;
		const schedule = rows("paymentSchedule");
		if (!t || props.disabled || !schedule.length) return;
		const next = schedule.map((row) => {
			const portion = Number(row.invoicePortion);
			const amount =
				Number.isFinite(portion) && row.invoicePortion !== "" && row.invoicePortion != null
					? ((Number(t.grandTotal.toFixed(2)) * portion) / 100).toFixed(2)
					: row.paymentAmount;
			return amount === row.paymentAmount ? row : { ...row, paymentAmount: amount };
		});
		if (next.some((row, i) => row !== schedule[i])) update({ paymentSchedule: next });
	},
);
const columns = (table: { key: string; columns: Field[] }): LineColumn[] =>
	table.columns.map((field) => ({
		key: field.key,
		label: table.key === "items" && field.key === "rate" ? "Rate (per unit)" : field.label,
		required: Boolean(field.required) && !field.readOnly,
		// Read-only tables show a link's name, not its id.
		value:
			(field.readOnly || (table as { readOnly?: boolean }).readOnly) && field.type === "link"
				? (line: Line) => linkNames.value[String(line[field.key] ?? "")] ?? String(line[field.key] ?? "")
				: undefined,
		kind:
			field.readOnly || (table.key === "items" && field.key === "amount")
				? "readonly"
				: field.type === "decimal" || field.type === "int"
					? ["rate", "amount", "taxAmount", "applicableCharges"].includes(field.key)
						? "amount"
						: "quantity"
					: "text",
	}));

function setCell(table: string, index: number, key: string, value: unknown) {
	update({ [table]: rows(table).map((line, i) => (i === index ? { ...line, [key]: value } : line)) });
}

let previousItems: unknown[] = [];
watch(
	() => rows("items").map((line) => line.itemId),
	async (itemIds) => {
		itemDetailsFailure.value = null;
		const changed = itemIds
			.map((id, index) => ({ id, index }))
			.filter(({ id, index }) => id && id !== previousItems[index]);
		previousItems = itemIds;
		const fields = new Set(
			form.value.tables.find((table) => table.key === "items")?.columns.map((field) => field.key),
		);
		for (const { id, index } of changed) {
			try {
				const priceListId = form.value.priceListField ? model.value[form.value.priceListField] : null;
				const details = await itemDetails(String(id), null, (priceListId as string | null) ?? null);
				const line = rows("items")[index];
				if (!line || line.itemId !== id) continue;
				const fill: Record<string, unknown> = {};
				if (fields.has("uomId") && !line.uomId) fill.uomId = details.uomId;
				if (fields.has("rate") && !line.rate && details.priceListRate) fill.rate = details.priceListRate;
				const warehouse = model.value.setWarehouseId || (details.isStockItem ? details.warehouseId : null);
				if (fields.has("warehouseId") && !line.warehouseId && warehouse) fill.warehouseId = warehouse;
				if (Object.keys(fill).length)
					update({ items: rows("items").map((row, i) => (i === index ? { ...row, ...fill } : row)) });
			} catch (cause) {
				itemDetailsFailure.value = toFailure(cause);
			}
		}
	},
);

// Asset forms fill a row from what was picked (a movement's source and custodian, a repair invoice's account), or
// clear a pick the API would refuse and say why under that field.
const pickErrors = ref<Record<string, string>>({});
const errors = computed(() => ({ ...props.fieldErrors, ...pickErrors.value }));
function onPick(table: string | null, key: string, fill: (id: string, line: Line) => Promise<Fill>) {
	const values = () => (table ? rows(table).map((line) => line[key]) : [model.value[key]]);
	const errorKey = (index: number) => (table ? `${table}.${index}.${key}` : key);
	let previous = values();
	watch(values, async (ids) => {
		const changed = ids.map((id, index) => ({ id, index })).filter(({ id, index }) => id !== previous[index]);
		previous = ids;
		if (props.disabled) return;
		for (const { id, index } of changed) {
			const { [errorKey(index)]: _, ...rest } = pickErrors.value;
			pickErrors.value = rest;
			if (!id) continue;
			try {
				const line = table ? rows(table)[index] : model.value;
				const result = await fill(String(id), line ?? {});
				const now = table ? rows(table)[index] : model.value;
				if (!now || now[key] !== id) continue;
				if (typeof result === "string") pickErrors.value = { ...pickErrors.value, [errorKey(index)]: result };
				const patch = typeof result === "string" ? { [key]: "" } : result;
				if (!table) update(patch);
				else update({ [table]: rows(table).map((row, i) => (i === index ? { ...row, ...patch } : row)) });
			} catch (cause) {
				pickErrors.value = { ...pickErrors.value, [errorKey(index)]: toFailure(cause).message };
			}
		}
	});
}
// A supplier brings its own currency (set when the supplier was made; the company's when it has none). The same
// currency as the company's needs no rate (1); another one leaves the rate empty, so the API reads it from
// Currency exchange on save instead of keeping an old rate from the previous currency.
const hasHeader = (key: string) => form.value.header.some((field) => field.key === key);
if (hasHeader("supplierId") && hasHeader("currency"))
	onPick(null, "supplierId", async (id) => {
		const supplier = await getMaster("Supplier", id);
		const home = company.value?.currency ?? "";
		const chosen = String(supplier.defaultCurrency ?? "") || home;
		if (!chosen || chosen === model.value.currency) return {};
		return { currency: chosen, conversionRate: chosen === home ? 1 : null };
	});
if (props.doctype === "Asset Movement") onPick("assets", "assetId", movementRow);
if (props.doctype === "Asset Capitalization") {
	onPick(null, "targetAssetId", capitalizationTarget);
	if (!props.disabled) void loadCompositeDrafts().catch(() => undefined);
}
if (props.doctype === "Asset Repair") onPick("invoices", "purchaseInvoiceId", repairInvoiceRow);

// A quality inspection's template fills the readings with its parameters and limits, as on the classic desk.
watch(
	() => model.value.templateId,
	async (next, previous) => {
		if (props.doctype !== "Quality Inspection" || props.disabled || !next || next === previous) return;
		if (previous === undefined && rows("readings").length) return;
		try {
			const template = await getMaster("Quality Inspection Template", String(next));
			const parameters = (template.parameters as Line[] | undefined) ?? [];
			update({
				readings: parameters.map((row) => ({
					parameterId: row.parameterId,
					numeric: row.numeric ?? true,
					minValue: row.minValue ?? "",
					maxValue: row.maxValue ?? "",
					value: row.value ?? "",
					reading: "",
					manualInspection: false,
					status: "",
				})),
			});
		} catch {
			// The readings can still be added by hand; the save names any that are missing.
		}
	},
);

watch(
	() => model.value.taxesAndChargesTemplateId,
	(next, previous) => {
		if (previous !== undefined && next !== previous && !props.disabled) update({ taxes: [] });
	},
);

// Names for the links in read-only tables (a production plan's raw materials).
const linkNames = ref<Record<string, string>>({});
watch(
	() =>
		form.value.tables
			.filter((table) => table.readOnly)
			.flatMap((table) =>
				table.columns
					.filter((field) => field.type === "link" && field.link)
					.flatMap((field) =>
						rows(table.key).map((line) => [String(field.link), String(line[field.key] ?? "")]),
					),
			)
			.filter(([, id]) => id && !(id in linkNames.value)),
	async (wanted) => {
		const found = await Promise.all(
			wanted.map(([doctype, id]) =>
				getMaster(doctype as Parameters<typeof getMaster>[0], id)
					.then((m) => [id, String(m.name ?? m.itemName ?? id)] as const)
					.catch(() => [id, id] as const),
			),
		);
		if (found.length) linkNames.value = { ...linkNames.value, ...Object.fromEntries(found) };
	},
	{ immediate: true },
);

// A production plan's raw materials follow its assembly rows' BOMs and planned quantities while it is edited.
let planRun = 0;
watch(
	() =>
		props.doctype === "Production Plan"
			? JSON.stringify(rows("items").map((row) => [row.bomId, row.plannedQty]))
			: null,
	async (key, previous) => {
		if (key === null || previous === undefined || props.disabled) return;
		const run = ++planRun;
		try {
			const materialItems = await planRawMaterials(rows("items"));
			if (run === planRun) update({ materialItems });
		} catch {
			// The API fills them on save.
		}
	},
);

// A maintenance log is made against a plan (one asset's maintenance): picking the plan shows its asset and offers its
// tasks; picking a task brings its due date.
const choices = ref<Record<string, { value: string; label: string }[]>>({});
const withChoices = (field: Field) =>
	choices.value[field.key] ? { ...field, choices: choices.value[field.key] } : field;
watch(
	() => (props.doctype === "Asset Maintenance Log" ? String(model.value.assetMaintenanceId ?? "") : null),
	async (plan, previous) => {
		if (plan === null) return;
		if (!plan) return void (choices.value = {});
		const row = (await getMaster("Asset Maintenance", plan).catch(() => null)) as Record<
			string,
			unknown
		> | null;
		const tasks = ((row?.tasks as Record<string, unknown>[] | undefined) ?? []).filter((task) => task.id);
		choices.value = {
			taskId: tasks.map((task) => ({
				value: String(task.id),
				label: [task.maintenanceTask, task.periodicity, task.maintenanceType].filter(Boolean).join(" · "),
			})),
		};
		if (props.disabled) return;
		const patch: Record<string, unknown> = { assetId: row?.assetId ?? model.value.assetId };
		if (previous !== undefined && previous !== plan) patch.taskId = "";
		update(patch);
	},
	{ immediate: true },
);
watch(
	() => (props.doctype === "Asset Maintenance Log" ? String(model.value.taskId ?? "") : null),
	async (task) => {
		if (!task || props.disabled) return;
		const row = (await getMaster("Asset Maintenance", String(model.value.assetMaintenanceId)).catch(
			() => null,
		)) as Record<string, unknown> | null;
		const picked = ((row?.tasks as Record<string, unknown>[] | undefined) ?? []).find(
			(t) => String(t.id) === task,
		);
		if (picked?.nextDueDate) update({ dueDate: picked.nextDueDate });
	},
);

// The header's warehouse (Set Warehouse) fills every item row that has none, as ERPNext does; a stock item needs one.
watch(
	() => [
		model.value.setWarehouseId,
		rows("items")
			.map((row) => row.warehouseId ?? "")
			.join("|"),
	],
	() => {
		const warehouse = model.value.setWarehouseId;
		if (
			!warehouse ||
			props.disabled ||
			!form.value.tables.some((t) => t.key === "items" && t.columns.some((c) => c.key === "warehouseId"))
		)
			return;
		const items = rows("items");
		if (items.some((row) => !row.warehouseId))
			update({ items: items.map((row) => (row.warehouseId ? row : { ...row, warehouseId: warehouse })) });
	},
);

// A payment through a bank account needs its reference number and date (the API refuses it otherwise).
const bankInvolved = ref(false);
watch(
	() =>
		props.doctype === "Payment Entry" ? [model.value.paidFromId, model.value.paidToId].map(String) : null,
	async (ids) => {
		if (!ids) return;
		const rows = await Promise.all(
			ids.filter((id) => id && id !== "undefined").map((id) => getMaster("Account", id).catch(() => null)),
		);
		bankInvolved.value = rows.some((row) => row?.accountType === "Bank");
	},
	{ immediate: true },
);

onMounted(() => {
	previousItems = rows("items").map((line) => line.itemId);
	if (Object.keys(model.value).length === 0 && !props.disabled) update(form.value.defaults());
});
</script>

<template>
	<MBanner
		v-if="itemDetailsFailure"
		type="warning"
		:message="`${itemDetailsFailure.message} You can still enter the item details manually.`"
	/>
	<MCard v-for="(section, index) in sections" :key="`section-${index}`" :title="section.title">
		<div
			:class="[
				'gap-4',
				doctype === 'Material Request'
					? 'grid lg:grid-cols-[minmax(20rem,1fr)_10rem_10rem_minmax(14rem,1fr)] lg:items-end'
					: doctype === 'Journal Entry'
						? 'grid md:grid-cols-2 lg:grid-cols-[12rem_10rem_10rem_minmax(12rem,1fr)]'
						: doctype === 'Sales Order'
							? section.title
								? ['Items', 'Taxes and Charges', 'Payment Terms'].includes(section.title)
									? 'grid grid-cols-1 md:grid-cols-[minmax(0,32rem)]'
									: section.title === 'More Info'
										? 'grid grid-cols-1 md:grid-cols-2'
										: 'flex flex-wrap items-start'
								: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(12rem,1.2fr)_10rem_10rem_minmax(12rem,1fr)]'
							: doctype === 'Request for Quotation' && !section.title
								? 'flex flex-wrap items-start'
								: doctype === 'Supplier Quotation' && !section.title
									? 'flex flex-wrap items-start lg:flex-nowrap'
									: doctype === 'Supplier Quotation' && section.title === 'Currency and Price List'
										? 'flex flex-wrap items-start lg:flex-nowrap'
										: doctype === 'Purchase Order' &&
											  (!section.title || section.title === 'Currency and Price List')
											? 'flex flex-wrap items-start lg:flex-nowrap'
											: 'grid md:grid-cols-2',
			]"
		>
			<MField
				v-for="field in section.fields.filter((field) => !['totalDebit', 'totalCredit'].includes(field.key))"
				:key="field.key"
				v-slot="f"
				:label="field.label"
				:required="field.required || field.requiredWhen?.(model, { bank: bankInvolved })"
				:error="errors[field.key]"
				:disabled="disabled || field.readOnly"
				:class="{
					'w-full md:w-40':
						(doctype === 'Request for Quotation' ||
							doctype === 'Supplier Quotation' ||
							doctype === 'Purchase Order') &&
						field.type === 'date',
					'w-full md:w-1/2 md:flex-none': doctype === 'Purchase Order' && field.key === 'supplierId',
					'w-full md:min-w-64 md:flex-1':
						(doctype === 'Supplier Quotation' && ['supplierId', 'quotationNumber'].includes(field.key)) ||
						(doctype === 'Supplier Quotation' &&
							section.title === 'Currency and Price List' &&
							field.key === 'buyingPriceListId') ||
						(doctype === 'Purchase Order' &&
							section.title === 'Currency and Price List' &&
							field.key === 'buyingPriceListId'),
					'w-full md:w-48 md:flex-none':
						(doctype === 'Supplier Quotation' || doctype === 'Purchase Order') &&
						section.title === 'Currency and Price List' &&
						field.key === 'currency',
					'w-full md:w-40 md:flex-none':
						(doctype === 'Supplier Quotation' || doctype === 'Purchase Order') &&
						section.title === 'Currency and Price List' &&
						field.key === 'conversionRate',
					'lg:col-start-1 lg:row-start-1': doctype === 'Journal Entry' && field.key === 'voucherType',
					'lg:col-start-2 lg:row-start-1': doctype === 'Journal Entry' && field.key === 'postingDate',
					'lg:col-start-3 lg:row-start-1': doctype === 'Journal Entry' && field.key === 'chequeDate',
					'lg:col-start-4 lg:row-start-1': doctype === 'Journal Entry' && field.key === 'chequeNo',
					'lg:col-start-1 lg:col-span-2 lg:row-start-2':
						doctype === 'Journal Entry' && field.key === 'userRemark',
				}"
			>
				<AppTransactionField
					v-model="model[field.key]"
					:field="withChoices(withLink(field, model))"
					:id="f.id"
					:invalid="f.invalid"
					:described-by="f.describedBy"
					:disabled="disabled || field.readOnly"
					:currency="currency"
				/>
			</MField>
			<div
				v-if="doctype === 'Journal Entry' && section.fields.some((field) => field.key === 'totalDebit')"
				class="grid gap-4 md:grid-cols-2 lg:col-span-full"
			>
				<MField
					v-for="field in section.fields.filter((field) => ['totalDebit', 'totalCredit'].includes(field.key))"
					:key="field.key"
					v-slot="f"
					:label="field.label"
					:error="errors[field.key]"
					:disabled="disabled || field.readOnly"
				>
					<AppTransactionField
						v-model="model[field.key]"
						:field="withChoices(withLink(field, model))"
						:id="f.id"
						:invalid="f.invalid"
						:described-by="f.describedBy"
						:disabled="disabled || field.readOnly"
						:currency="currency"
					/>
				</MField>
			</div>
		</div>
	</MCard>

	<GetItemsFrom
		v-if="['Purchase Order', 'Purchase Receipt', 'Purchase Invoice'].includes(doctype) && !disabled"
		:doctype="doctype"
		:model="model"
		@update="update"
	/>
	<MCard v-for="table in form.tables" :key="table.key" :title="table.label">
		<p v-if="fieldErrors?.[table.key]" class="text-label text-danger">{{ fieldErrors[table.key] }}</p>
		<MLinesTable
			:model-value="rows(table.key)"
			:columns="columns(table)"
			:new-line="() => blank(table.columns)"
			:path="table.key"
			:errors="errors"
			:empty-text="table.emptyText"
			:number-label="table.numberLabel"
			:readonly="disabled || table.readOnly"
			:caption="table.label"
			:currency="currency"
			add-label="Add Row"
			@update:model-value="(value) => update({ [table.key]: value })"
		>
			<template v-for="column in table.columns" #[`cell-${column.key}`]="cell">
				<span
					v-if="column.readOnly || computedCell(table.key, column.key, cell.line)"
					class="block py-1 text-right tabular text-muted"
				>
					{{ display(table.key, cell.index, column.key) }}
				</span>
				<AppTransactionField
					v-else
					:field="withLink(column, cell.line)"
					:model-value="cell.line[column.key]"
					:id="cell.id"
					:aria-label="cell.label"
					:invalid="cell.invalid"
					:described-by="cell.describedBy"
					:disabled="disabled || table.readOnly"
					:bare="true"
					:currency="currency"
					@update:model-value="(value) => setCell(table.key, cell.index, column.key, value)"
				/>
			</template>
		</MLinesTable>
		<p
			v-if="table.key === 'taxes' && model.taxesAndChargesTemplateId && rows('taxes').length === 0"
			class="text-label text-muted"
		>
			The template's taxes are added when you save.
		</p>
	</MCard>

	<MCard v-if="totals" title="Totals">
		<dl class="grid grid-cols-2 gap-x-6 gap-y-2 sm:max-w-md" aria-label="Totals">
			<dt class="text-label text-muted">Net Total</dt>
			<dd class="text-right tabular">{{ money(totals.netTotal) }}</dd>
			<dt class="text-label text-muted">Taxes and Charges Added</dt>
			<dd class="text-right tabular">{{ money(totals.taxesAndChargesAdded) }}</dd>
			<dt class="text-label text-muted">Taxes and Charges Deducted</dt>
			<dd class="text-right tabular">{{ money(totals.taxesAndChargesDeducted) }}</dd>
			<dt class="font-medium">Grand Total</dt>
			<dd class="text-right font-medium tabular">{{ money(totals.grandTotal) }}</dd>
			<template v-if="!model.disableRoundedTotal">
				<dt class="text-label text-muted">Rounding Adjustment</dt>
				<dd class="text-right tabular">{{ money(totals.roundingAdjustment) }}</dd>
				<dt class="text-label text-muted">Rounded Total</dt>
				<dd class="text-right tabular">{{ money(totals.roundedTotal) }}</dd>
			</template>
		</dl>
	</MCard>
</template>
