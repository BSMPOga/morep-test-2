import { apiRequest } from "../../api/client";
import {
	createDocument,
	documentAction,
	getDocument,
	pageDocuments,
	saveDraft,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { getMaster, optionsByIds } from "../../modules/masters/masters.api";

// Asset list rows carry the computed fields the register shows.
export interface AssetRow extends DocumentRow {
	status: string;
	assetName: string | null;
	location: string | null;
	valueAfterDepreciation: string | null;
}

export async function pageAssets(offset: number, limit: number) {
	const page = await pageDocuments("Asset", { offset, limit });
	return { rows: page.rows as AssetRow[], total: page.total };
}

// The list route does not carry the cost, so a page of rows reads each asset (api-gaps.md: assets list cost).
export async function assetCosts(names: string[]): Promise<Record<string, string>> {
	const docs = await Promise.all(names.map((name) => getDocument("Asset", name).catch(() => null)));
	const costs: Record<string, string> = {};
	for (const doc of docs) {
		const total = doc?.payload?.totalAssetCost ?? doc?.payload?.netPurchaseAmount;
		if (doc && typeof total === "string") costs[doc.name] = total;
	}
	return costs;
}

export { assetSellable } from "../../modules/assets/sellable";

export interface DepreciationResult {
	posted: number;
	failed: { asset: string; message: string }[];
}
export const postDepreciation = (date: string) =>
	apiRequest<DepreciationResult>("/assets/post-depreciation", { auth: true, body: { date } });

export const depreciateAsset = (name: string) => documentAction("Asset", name, "depreciate");
export const scrapAsset = (name: string, date: string) => documentAction("Asset", name, "scrap", { date });

export interface LogRow extends DocumentRow {
	status: string;
	assetName: string | null;
	date: string | null;
}
export interface MaintenanceTask {
	id: string;
	maintenanceTask: string;
	assignToId: string | null;
	nextDueDate: string | null;
}
export interface OpenLog {
	name: string;
	assetName: string;
	due: string;
	status: string;
	task: string;
	who: string;
}

// Maintenance logs still to do (drafts), with the task and who it is assigned to, from the asset's plan.
export async function openLogs(): Promise<OpenLog[]> {
	const page = await pageDocuments("Asset Maintenance Log", { limit: 200 });
	const drafts = (page.rows as LogRow[]).filter((r) => r.docstatus === 0);
	const full = await Promise.all(drafts.map((r) => getDocument(r.doctype, r.name)));
	const plans = [...new Set(full.map((d) => String(d.payload?.assetMaintenanceId ?? "")).filter(Boolean))];
	const planTasks = new Map<string, MaintenanceTask[]>();
	await Promise.all(
		plans.map(async (id) => {
			const plan = await getMaster("Asset Maintenance", id).catch(() => null);
			planTasks.set(id, (plan?.tasks as MaintenanceTask[] | undefined) ?? []);
		}),
	);
	const users = await optionsByIds(
		"User",
		[...planTasks.values()].flat().map((t) => t.assignToId ?? ""),
	).catch(() => []);
	const userName = new Map(users.map((u) => [u.id, u.name]));
	return drafts
		.map((row, i) => {
			const payload = full[i]?.payload ?? {};
			const task = planTasks.get(String(payload.assetMaintenanceId))?.find((t) => t.id === payload.taskId);
			return {
				name: row.name,
				assetName: row.assetName ?? "",
				due: String(payload.dueDate ?? row.date ?? ""),
				status: String(payload.status ?? row.status),
				task: task?.maintenanceTask ?? "",
				who: task?.assignToId ? (userName.get(task.assignToId) ?? "") : "",
			};
		})
		.sort((a, b) => a.due.localeCompare(b.due));
}

// ---- Repairs and stops ----

export interface RepairPart {
	itemId: string;
	itemName: string;
	qty: string;
	warehouseId: string;
}
export interface Repair {
	name: string;
	docstatus: number;
	status: string;
	createdAt: string;
	assetId: string;
	assetName: string;
	failureDate: string;
	description: string;
	capitalize: boolean;
	parts: RepairPart[];
	payload: Record<string, unknown>;
}

export async function loadRepair(name: string): Promise<Repair> {
	const doc = await getDocument("Asset Repair", name);
	const payload = doc.payload ?? {};
	const stock = (payload.stockItems as { itemId: string; qty: string; warehouseId: string }[]) ?? [];
	const [assets, items] = await Promise.all([
		optionsByIds("Asset", [String(payload.assetId)]).catch(() => []),
		optionsByIds(
			"Item",
			stock.map((s) => s.itemId),
		).catch(() => []),
	]);
	const itemName = new Map(items.map((i) => [i.id, i.name]));
	return {
		name: doc.name,
		docstatus: doc.docstatus,
		status: String(payload.status ?? payload.repairStatus ?? ""),
		createdAt: doc.createdAt,
		assetId: String(payload.assetId),
		// Asset options read "Name (ACC-ASS-2026-00003)"; screens show the name.
		assetName: (assets[0]?.name ?? "").replace(/\s*\(ACC-ASS-[\w-]+\)$/, ""),
		failureDate: String(payload.failureDate ?? ""),
		description: String(payload.description ?? ""),
		capitalize: Boolean(payload.capitalizeRepairCost),
		parts: stock.map((s) => ({ ...s, itemName: itemName.get(s.itemId) ?? "" })),
		payload,
	};
}

// The body a repair is saved with: the loaded payload without the figures the API works out.
const repairBody = (payload: Record<string, unknown>) => {
	const body = { ...payload };
	for (const key of ["status", "repairCost", "consumedItemsCost"]) delete body[key];
	return body;
};

export interface NewRepair {
	assetId: string;
	failureDate: string;
	description: string;
	capitalizeRepairCost: boolean;
	stockItems: { itemId: string; warehouseId: string; qty: string }[];
}

// A repair logged as Pending: the asset shows "In repair" until it is completed.
export async function logRepair(input: NewRepair): Promise<DocumentRow> {
	const draft = await createDocument("Asset Repair");
	return saveDraft("Asset Repair", draft.name, { ...input, repairStatus: "Pending" });
}

// Completing saves the repair as Completed on a date, then submits it (a pending repair cannot be submitted).
export async function completeRepair(repair: Repair, completionDate: string): Promise<DocumentRow> {
	await saveDraft("Asset Repair", repair.name, {
		...repairBody(repair.payload),
		repairStatus: "Completed",
		completionDate,
	});
	return submitDocument("Asset Repair", repair.name);
}

// The date the asset was last serviced: its latest completed maintenance log.
export async function lastService(assetName: string): Promise<string | null> {
	const page = await pageDocuments("Asset Maintenance Log", { limit: 200 });
	const done = (page.rows as LogRow[]).filter((r) => r.docstatus === 1 && r.assetName === assetName);
	const docs = await Promise.all(done.map((r) => getDocument(r.doctype, r.name)));
	const dates = docs.map((d) => String(d.payload?.completionDate ?? "")).filter(Boolean);
	return dates.sort().at(-1) ?? null;
}
