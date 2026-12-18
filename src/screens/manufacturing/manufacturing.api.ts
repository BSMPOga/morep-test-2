import { apiRequest } from "../../api/client";
import {
	getDocument,
	makeFrom,
	pageDocuments,
	saveDraft,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { createMaster, optionsByIds, pageMasters } from "../../modules/masters/masters.api";
import type { LinkDoctype } from "../../modules/masters/definitions";
import { bomSchema } from "../../shared/manufacturing";
import type { z } from "zod";

// Calls behind the manufacturing screens (Figma pages 12 and 18). Everything goes through the imported API client
// and document helpers; nothing here changes the back end.

export type Payload = Record<string, unknown>;
export const str = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
export const num = (value: unknown): number => Number(value ?? 0) || 0;
const rows = (value: unknown): Payload[] => (Array.isArray(value) ? (value as Payload[]) : []);
const payloadOf = (doc: DocumentRow): Payload => doc.payload ?? {};

// id -> display name for a set of linked records (items, workstations, suppliers ...).
export async function namesOf(doctype: LinkDoctype, ids: string[]): Promise<Map<string, string>> {
	const options = ids.length ? await optionsByIds(doctype, ids) : [];
	return new Map(options.map((option) => [option.id, option.name]));
}

// ---- Stock on hand (to tell whether a work order's materials are there) ----------------------------------------

export async function stockOnHand(): Promise<Map<string, number>> {
	const lines = await apiRequest<{ itemId: string; balanceQty: string }[]>("/stock/balance", { auth: true });
	const byItem = new Map<string, number>();
	for (const line of lines) byItem.set(line.itemId, (byItem.get(line.itemId) ?? 0) + num(line.balanceQty));
	return byItem;
}

// ---- Work orders ------------------------------------------------------------------------------------------------

export type MaterialLine = {
	itemId: string;
	item: string;
	needed: number;
	available: number;
	short: number;
};

export type WorkOrder = {
	doc: DocumentRow;
	name: string;
	status: string;
	itemId: string;
	item: string;
	qty: number;
	producedQty: number;
	transferredQty: number;
	bomId: string;
	bom: string;
	stationIds: string[];
	stations: string[];
	hasDemand: boolean;
	materials: MaterialLine[];
	shortCount: number;
};

function materialsOf(
	payload: Payload,
	stock: Map<string, number>,
	items: Map<string, string>,
): MaterialLine[] {
	const needed = new Map<string, number>();
	for (const row of rows(payload.items)) {
		const required = num(row.requiredQty) - num(row.transferredQty);
		needed.set(str(row.itemId), (needed.get(str(row.itemId)) ?? 0) + Math.max(required, 0));
	}
	return [...needed].map(([itemId, qty]) => {
		const available = stock.get(itemId) ?? 0;
		return {
			itemId,
			item: items.get(itemId) ?? itemId,
			needed: qty,
			available,
			short: Math.max(qty - available, 0),
		};
	});
}

export async function loadWorkOrders(docs: DocumentRow[]): Promise<WorkOrder[]> {
	const stock = await stockOnHand();
	const payloads = docs.map(payloadOf);
	const ids = (key: string) => payloads.flatMap((p) => [str(p[key])]).filter(Boolean);
	const itemIds = [
		...ids("productionItemId"),
		...payloads.flatMap((p) => rows(p.items).map((row) => str(row.itemId))),
	];
	const stationIds = payloads.flatMap((p) => rows(p.operations).map((row) => str(row.workstationId)));
	const [items, stations, boms] = await Promise.all([
		namesOf("Item", itemIds),
		namesOf("Workstation", stationIds.filter(Boolean)),
		namesOf("BOM", ids("bomId")),
	]);
	return docs.map((doc, index) => {
		const payload = payloads[index];
		const materials = materialsOf(payload, stock, items);
		const stationList = [
			...new Set(
				rows(payload.operations)
					.map((row) => str(row.workstationId))
					.filter(Boolean),
			),
		];
		return {
			doc,
			name: doc.name,
			status: str(payload.status),
			itemId: str(payload.productionItemId),
			item: items.get(str(payload.productionItemId)) ?? "",
			qty: num(payload.qty),
			producedQty: num(payload.producedQty),
			transferredQty: num(payload.materialTransferredForManufacturing),
			bomId: str(payload.bomId),
			bom: boms.get(str(payload.bomId)) ?? "",
			stationIds: stationList,
			stations: stationList.map((id) => stations.get(id) ?? id),
			hasDemand: Boolean(payload.salesOrderItemId),
			materials,
			shortCount: materials.filter((line) => line.short > 0).length,
		};
	});
}

export async function draftWorkOrders(): Promise<WorkOrder[]> {
	const page = await pageDocuments("Work Order", { docstatus: 0, limit: 50 });
	const docs = await Promise.all(page.rows.map((row) => getDocument("Work Order", row.name)));
	return loadWorkOrders(docs);
}

export async function workOrderByName(name: string): Promise<WorkOrder> {
	const doc = await getDocument("Work Order", name);
	return (await loadWorkOrders([doc]))[0];
}

// A work order by its record id (a job card holds the id, the screens use the number).
export async function workOrderById(id: string): Promise<WorkOrder | null> {
	const page = await pageDocuments("Work Order", { ids: [id], limit: 1 });
	if (!page.rows.length) return null;
	return workOrderByName(page.rows[0].name);
}

// What a draft still lacks before it can be released (the API refuses it otherwise).
export function missingOf(order: WorkOrder): string[] {
	const p = payloadOf(order.doc);
	return [
		!order.itemId && "item to manufacture",
		!order.bomId && "BOM",
		!(order.qty > 0) && "quantity",
		!str(p.plannedStartDate) && "planned start date",
		!order.materials.length && "materials",
	].filter((x): x is string => Boolean(x));
}

export const releaseWorkOrder = (name: string) => submitDocument("Work Order", name);

// Manufacture for a quantity: a stock entry made from the work order, then posted.
export async function finishWorkOrder(name: string, qty: number): Promise<DocumentRow> {
	const entry = await makeFrom("Stock Entry", "Work Order", name, {
		purpose: "Manufacture",
		qty: String(qty),
	});
	return submitDocument("Stock Entry", entry.name);
}

// ---- Shop floor -------------------------------------------------------------------------------------------------

export type Station = {
	workstationId: string;
	station: string;
	status: "Production" | "Idle" | "Off";
	job: string;
	jobName: string;
	workOrder: string;
	progress: string;
};

export async function loadStations(): Promise<Station[]> {
	const floors = await pageMasters("Plant Floor", { limit: 20 });
	const stations = floors.rows.flatMap((floor) =>
		rows(floor.workstations).map((row) => ({
			workstationId: str(row.workstationId),
			station: str(row.workstation),
			status: str(row.status) as Station["status"],
		})),
	);
	const open = await pageDocuments("Job Card", { docstatus: 0, limit: 100 });
	const cards = await Promise.all(open.rows.map((row) => getDocument("Job Card", row.name)));
	const orderIds = cards.map((card) => str(payloadOf(card).workOrderId));
	const orders = await Promise.all(
		[...new Set(orderIds)].map(async (id) => [id, await workOrderById(id)] as const),
	);
	const orderOf = new Map(orders);
	const operations = await namesOf(
		"Operation",
		cards.map((card) => str(payloadOf(card).operationId)),
	);
	return stations.map((station) => {
		const card = cards.find((c) => str(payloadOf(c).workstationId) === station.workstationId);
		const payload = card ? payloadOf(card) : {};
		const order = card ? orderOf.get(str(payload.workOrderId)) : null;
		return {
			...station,
			job: card ? `${card.name} ${operations.get(str(payload.operationId)) ?? ""}`.trim() : "",
			jobName: card?.name ?? "",
			workOrder: order?.name ?? "",
			progress: card ? `${num(payload.totalCompletedQty)} of ${num(payload.forQuantity)}` : "",
		};
	});
}

// ---- Job cards (shop floor tablet) ---------------------------------------------------------------------------------

export interface JobCard {
	doc: DocumentRow;
	name: string;
	status: string;
	forQuantity: number;
	completed: number;
	minutes: number;
	planMinutes: number;
	operation: string;
	station: string;
	stationId: string;
	workOrder: string;
	timeLogs: Payload[];
	startedAt: string;
}

export async function loadJobCard(name: string): Promise<JobCard> {
	const doc = await getDocument("Job Card", name);
	const payload = payloadOf(doc);
	const [operations, stations, order] = await Promise.all([
		namesOf("Operation", [str(payload.operationId)]),
		namesOf("Workstation", [str(payload.workstationId)]),
		workOrderById(str(payload.workOrderId)),
	]);
	const logs = rows(payload.timeLogs);
	const plan = rows(order?.doc.payload?.operations).find(
		(row) => str(row.id) === str(payload.workOrderOperationId),
	);
	return {
		doc,
		name: doc.name,
		status: str(payload.status),
		forQuantity: num(payload.forQuantity),
		completed: num(payload.totalCompletedQty),
		minutes: num(payload.totalTimeInMins),
		planMinutes: num(plan?.timeInMins),
		operation: operations.get(str(payload.operationId)) ?? "",
		station: stations.get(str(payload.workstationId)) ?? "",
		stationId: str(payload.workstationId),
		workOrder: order?.name ?? "",
		timeLogs: logs,
		startedAt: str(logs[0]?.fromTime),
	};
}

// Record output: a time log from the last log's end (or the card's start) to now, with the good quantity; once the
// whole quantity is done the card is submitted.
export async function recordOutput(card: JobCard, good: number): Promise<DocumentRow> {
	const now = new Date();
	const last = card.timeLogs[card.timeLogs.length - 1];
	const from = last?.toTime ? new Date(str(last.toTime)) : new Date(now.getTime() - 60_000);
	const logs = [
		...card.timeLogs.map((log) => ({
			fromTime: log.fromTime,
			toTime: log.toTime,
			completedQty: log.completedQty,
		})),
		{
			fromTime: (from < now ? from : new Date(now.getTime() - 60_000)).toISOString(),
			toTime: now.toISOString(),
			completedQty: String(good),
		},
	];
	const saved = await saveDraft("Job Card", card.name, { ...payloadOf(card.doc), timeLogs: logs });
	if (num(payloadOf(saved).totalCompletedQty) >= card.forQuantity)
		return submitDocument("Job Card", card.name);
	return saved;
}

// ---- Subcontracting ---------------------------------------------------------------------------------------------

export interface Subcontract {
	doc: DocumentRow;
	name: string;
	status: string;
	supplier: string;
	item: string;
	qty: number;
	rate: number;
	receivedQty: number;
	date: string;
	supplied: { item: string; required: number; supplied: number }[];
	allSent: boolean;
}

export async function openSubcontracts(): Promise<DocumentRow[]> {
	const page = await pageDocuments("Subcontracting Order", { docstatus: 1, limit: 50 });
	return page.rows.filter((row) => !["Completed", "Cancelled"].includes(str(row.status)));
}

export async function loadSubcontract(name: string): Promise<Subcontract> {
	const doc = await getDocument("Subcontracting Order", name);
	const payload = payloadOf(doc);
	const lines = rows(payload.items);
	const supplied = rows(payload.suppliedItems);
	const [suppliers, items] = await Promise.all([
		namesOf("Supplier", [str(payload.supplierId)]),
		namesOf("Item", [...lines.map((row) => str(row.itemId)), ...supplied.map((row) => str(row.itemId))]),
	]);
	const first = lines[0] ?? {};
	return {
		doc,
		name: doc.name,
		status: str(payload.status),
		supplier: suppliers.get(str(payload.supplierId)) ?? "",
		item: items.get(str(first.itemId)) ?? "",
		qty: lines.reduce((sum, row) => sum + num(row.qty), 0),
		rate: num(first.rate),
		receivedQty: lines.reduce((sum, row) => sum + num(row.receivedQty), 0),
		date: str(payload.transactionDate),
		supplied: supplied.map((row) => ({
			item: items.get(str(row.itemId)) ?? "",
			required: num(row.requiredQty),
			supplied: num(row.suppliedQty),
		})),
		allSent: supplied.length > 0 && supplied.every((row) => num(row.suppliedQty) >= num(row.requiredQty)),
	};
}

export async function sendMaterial(name: string): Promise<DocumentRow> {
	const entry = await makeFrom("Stock Entry", "Subcontracting Order", name);
	return submitDocument("Stock Entry", entry.name);
}

// A receipt made from the order for `qty` finished units, then posted.
export async function receiveFinished(name: string, qty: number): Promise<DocumentRow> {
	const draft = await makeFrom("Subcontracting Receipt", "Subcontracting Order", name);
	const payload = payloadOf(draft);
	const items = rows(payload.items).map((row, index) => (index === 0 ? { ...row, qty: String(qty) } : row));
	await saveDraft("Subcontracting Receipt", draft.name, { ...payload, items });
	return submitDocument("Subcontracting Receipt", draft.name);
}

// ---- Bills of materials -----------------------------------------------------------------------------------------

export type BomLine = {
	item: string;
	qty: string;
	cost: string;
};
export type BomOperationLine = {
	operation: string;
	station: string;
	minutes: string;
	cost: string;
};
export interface BomView {
	doc: DocumentRow;
	name: string;
	status: string;
	item: string;
	quantity: string;
	totalCost: string;
	updated: string;
	materials: BomLine[];
	operations: BomOperationLine[];
}

export async function loadBom(name: string): Promise<BomView> {
	const doc = await getDocument("BOM", name);
	const payload = payloadOf(doc);
	const items = rows(payload.items);
	const operations = rows(payload.operations);
	const [itemNames, opNames, stationNames] = await Promise.all([
		namesOf("Item", [str(payload.itemId), ...items.map((row) => str(row.itemId))]),
		namesOf(
			"Operation",
			operations.map((row) => str(row.operationId)),
		),
		namesOf("Workstation", operations.map((row) => str(row.workstationId)).filter(Boolean)),
	]);
	return {
		doc,
		name: doc.name,
		status: str(payload.status),
		item: itemNames.get(str(payload.itemId)) ?? "",
		quantity: str(payload.quantity),
		totalCost: str(payload.totalCost),
		updated: doc.createdAt,
		materials: items.map((row) => ({
			item: itemNames.get(str(row.itemId)) ?? "",
			qty: str(row.qty),
			cost: str(row.amount),
		})),
		operations: operations.map((row) => ({
			operation: opNames.get(str(row.operationId)) ?? "",
			station: stationNames.get(str(row.workstationId)) ?? "",
			minutes: str(row.timeInMins),
			cost: str(row.operatingCost),
		})),
	};
}

export type BomDraft = z.infer<typeof bomSchema>;

// Creates the draft BOM, saves its rows and submits it. Server messages come back as ApiError for the screen.
export async function createBom(draft: BomDraft): Promise<DocumentRow> {
	const created = await apiRequest<DocumentRow>("/documents/BOM", { auth: true, method: "POST" });
	await saveDraft("BOM", created.name, { ...draft });
	return submitDocument("BOM", created.name);
}

// ---- Stops ------------------------------------------------------------------------------------------------------

export interface StopReport {
	workstationId: string;
	stopReason: string;
	remarks: string;
}

// A Downtime Entry that starts now and stays open (no To Time) until the fix is reported.
export const reportStop = (report: StopReport) =>
	createMaster("Downtime Entry", {
		workstationId: report.workstationId,
		fromTime: new Date().toISOString(),
		stopReason: report.stopReason,
		remarks: report.remarks,
	});

// ---- Production plan raw materials ------------------------------------------------------------------------------

// A plan's raw materials from each assembly row's BOM: BOM qty per unit × planned qty, summed by item, with stock
// on hand as the projected qty and the shortfall as the quantity to request. The API recalculates on save.
const bomCache = new Map<string, Promise<Payload>>();
function bomPayload(id: string): Promise<Payload> {
	if (!bomCache.has(id))
		bomCache.set(
			id,
			pageDocuments("BOM", { ids: [id], limit: 1 }).then((page) =>
				page.rows[0] ? getDocument("BOM", page.rows[0].name).then(payloadOf) : {},
			),
		);
	return bomCache.get(id)!;
}
export async function planRawMaterials(
	assemblies: Record<string, unknown>[],
): Promise<Record<string, unknown>[]> {
	const lines = assemblies.filter((row) => str(row.bomId) && num(row.plannedQty) > 0);
	if (!lines.length) return [];
	const [stock, boms] = await Promise.all([
		stockOnHand(),
		Promise.all(lines.map((row) => bomPayload(str(row.bomId)))),
	]);
	const needed = new Map<string, number>();
	lines.forEach((row, i) => {
		const bom = boms[i];
		const per = num(row.plannedQty) / (num(bom.quantity) || 1);
		for (const part of rows(bom.items))
			needed.set(str(part.itemId), (needed.get(str(part.itemId)) ?? 0) + num(part.qty) * per);
	});
	return [...needed].map(([itemId, required]) => {
		const projected = stock.get(itemId) ?? 0;
		return {
			itemId,
			requiredQty: String(required),
			projectedQty: String(projected),
			quantity: String(Math.max(required - projected, 0)),
		};
	});
}
