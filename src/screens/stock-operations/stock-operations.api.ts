import { apiDownload } from "../../api/client";
import {
	getDocument,
	makeFrom,
	pageDocuments,
	saveDraft,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";
import type { LinkDoctype } from "../../modules/masters/definitions";

// Calls of the stock-operations screens: pick lists, dispatch (a delivery note) and quality inspections. Everything
// goes through the document API; names of linked records are looked up by id (links hold the id).

type Payload = Record<string, unknown>;

export const str = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
export const num = (value: unknown): number => Number(value ?? 0) || 0;
export const payloadOf = (doc: DocumentRow): Payload => doc.payload ?? {};
export const rowsOf = (doc: DocumentRow, key = "items"): Payload[] =>
	(payloadOf(doc)[key] as Payload[] | undefined) ?? [];
export const pickQuantity = (row: Payload): number => num(row.stockQty) || num(row.qty);
export const pickQuantityValue = (row: Payload): string =>
	num(row.qty) > 0 ? str(row.qty) : str(row.stockQty);

export type Names = Record<string, string>;

// id → display name for every id of a doctype used by the rows.
async function namesFor(doctype: LinkDoctype, ids: unknown[]): Promise<Names> {
	const wanted = ids.map(str).filter(Boolean);
	if (!wanted.length) return {};
	const options = await optionsByIds(doctype, wanted).catch(() => []);
	return Object.fromEntries(options.map((o) => [o.id, o.name]));
}

// The sales order a row came from: the API names only the order row (salesOrderItemId), so look through the newest
// submitted orders for the one holding it (api-gaps.md).
async function salesOrderOf(rows: Payload[]): Promise<string | null> {
	const wanted = new Set(rows.map((r) => str(r.salesOrderItemId)).filter(Boolean));
	if (!wanted.size) return null;
	const page = await pageDocuments("Sales Order", { docstatus: 1, limit: 30 });
	for (const order of page.rows) {
		const full = await getDocument("Sales Order", order.name);
		if (rowsOf(full).some((r) => wanted.has(str(r.id)))) return order.name;
	}
	return null;
}

export interface PickView {
	doc: DocumentRow;
	salesOrder: string | null;
	customer: string;
	items: Names;
	warehouses: Names;
	batches: Names;
}

export async function loadPick(name: string): Promise<PickView> {
	const doc = await getDocument("Pick List", name);
	const rows = rowsOf(doc);
	const body = payloadOf(doc);
	const [items, warehouses, batches, customers, salesOrder] = await Promise.all([
		namesFor(
			"Item",
			rows.map((r) => r.itemId),
		),
		namesFor(
			"Warehouse",
			rows.map((r) => r.warehouseId),
		),
		namesFor(
			"Batch",
			rows.map((r) => r.batchId),
		),
		namesFor("Customer", [body.customerId]),
		salesOrderOf(rows).catch(() => null),
	]);
	return { doc, salesOrder, customer: customers[str(body.customerId)] ?? "", items, warehouses, batches };
}

export function salesOrdersToPick(rows: DocumentRow[]): DocumentRow[] {
	return rows.filter((row) => {
		if (row.docstatus !== 1) return false;
		const body = payloadOf(row);
		const status = str(row.status ?? body.status);
		return !["On Hold", "Closed", "Completed"].includes(status) && num(body.perDelivered) < 100;
	});
}

export const createPickFromSalesOrder = (name: string) => makeFrom("Pick List", "Sales Order", name);

// Save what has been picked (qty per row id) and submit the list. The server refuses a qty above the row's.
export async function submitPick(doc: DocumentRow, picked: Record<string, number>): Promise<DocumentRow> {
	const body = payloadOf(doc);
	if (doc.docstatus === 0) {
		await saveDraft("Pick List", doc.name, {
			purpose: body.purpose,
			customerId: body.customerId ?? null,
			parentWarehouseId: body.parentWarehouseId ?? null,
			pickManually: body.pickManually ?? false,
			items: rowsOf(doc).map((r) => ({
				itemId: r.itemId,
				qty: pickQuantityValue(r),
				uomId: r.uomId ?? null,
				warehouseId: r.warehouseId ?? null,
				batchId: r.batchId ?? null,
				serialNos: r.serialNos ?? null,
				salesOrderItemId: r.salesOrderItemId ?? null,
				pickedQty: String(picked[str(r.id)] ?? r.qty),
			})),
		});
	}
	return submitDocument("Pick List", doc.name);
}

export const deliveryFromPick = (name: string) => makeFrom("Delivery Note", "Pick List", name);

export interface DispatchView {
	doc: DocumentRow;
	customer: string;
	items: Names;
	pickList: string | null;
	salesOrder: string | null;
}

export async function loadDispatch(name: string): Promise<DispatchView> {
	const doc = await getDocument("Delivery Note", name);
	const rows = rowsOf(doc);
	const body = payloadOf(doc);
	const [items, customers] = await Promise.all([
		namesFor(
			"Item",
			rows.map((r) => r.itemId),
		),
		namesFor("Customer", [body.customerId]),
	]);
	// The pick list the note came from, found by its row ids.
	let pickList: string | null = null;
	const pickRowIds = new Set(rows.map((r) => str(r.pickListItemId)).filter(Boolean));
	if (pickRowIds.size) {
		const page = await pageDocuments("Pick List", { docstatus: 1, limit: 30 }).catch(() => null);
		for (const row of page?.rows ?? []) {
			const full = await getDocument("Pick List", row.name);
			if (rowsOf(full).some((r) => pickRowIds.has(str(r.id)))) {
				pickList = row.name;
				break;
			}
		}
	}
	const salesOrder = await salesOrderOf(rows).catch(() => null);
	return { doc, customer: customers[str(body.customerId)] ?? "", items, pickList, salesOrder };
}

export const submitDispatch = (name: string) => submitDocument("Delivery Note", name);

export async function downloadPdf(doctype: string, name: string): Promise<void> {
	const blob = await apiDownload(`/documents/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}/pdf`);
	const url = URL.createObjectURL(blob);
	window.open(url, "_blank", "noopener");
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export interface InspectionView {
	doc: DocumentRow;
	item: string;
	reference: string;
	template: string;
	parameters: Names;
}

// The inspection to work on: the one named, else the oldest draft waiting for the inspector.
export async function loadInspection(id?: string): Promise<InspectionView | null> {
	let name = id;
	if (!name) {
		const page = await pageDocuments("Quality Inspection", { docstatus: 0, order: "oldest", limit: 1 });
		name = page.rows[0]?.name;
		if (!name) return null;
	}
	const doc = await getDocument("Quality Inspection", name);
	const body = payloadOf(doc);
	const readings = rowsOf(doc, "readings");
	const refType = str(body.referenceType) as LinkDoctype;
	const [items, templates, parameters, refs] = await Promise.all([
		namesFor("Item", [body.itemId]),
		namesFor("Quality Inspection Template" as LinkDoctype, [body.templateId]),
		namesFor(
			"Quality Inspection Parameter" as LinkDoctype,
			readings.map((r) => r.parameterId),
		),
		refType && body.referenceId ? namesFor(refType, [body.referenceId]) : Promise.resolve({} as Names),
	]);
	return {
		doc,
		item: items[str(body.itemId)] ?? "",
		reference: refs[str(body.referenceId)] ?? "",
		template: templates[str(body.templateId)] ?? "",
		parameters,
	};
}

// Accept (save the typed readings, submit; the result follows the readings) or reject the batch (a manual Rejected
// result, then submit).
export async function decideInspection(
	doc: DocumentRow,
	accept: boolean,
	readings: Record<string, string>,
): Promise<DocumentRow> {
	if (doc.docstatus === 0) {
		await saveDraft("Quality Inspection", doc.name, {
			...payloadOf(doc),
			status: accept ? "Accepted" : "Rejected",
			readings: rowsOf(doc, "readings").map((r) => ({ ...r, reading: readings[str(r.id)] ?? r.reading })),
			...(accept ? {} : { manualInspection: true }),
		});
	}
	return submitDocument("Quality Inspection", doc.name);
}

export const touched = (doc: DocumentRow): string =>
	(doc as DocumentRow & { updatedAt?: string }).updatedAt ?? doc.createdAt;

// A validation failure's banner names what the server refused ("sampleSize: …"), not just "check the fields".
export function explain<
	F extends { message: string; fieldErrors: { field: string; message: string }[] } | null,
>(failure: F): F {
	if (!failure || !failure.fieldErrors.length) return failure;
	return { ...failure, message: failure.fieldErrors.map((e) => `${e.field}: ${e.message}`).join(" ") };
}
