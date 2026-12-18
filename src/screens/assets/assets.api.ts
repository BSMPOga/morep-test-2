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
import { getMaster, optionsByIds, pageMasters } from "../../modules/masters/masters.api";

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
// One task of a maintenance plan still to do: its open log when the API has opened one (`name`), else none yet.
export interface OpenLog {
	key: string;
	name: string;
	planId: string;
	taskId: string;
	assetName: string;
	due: string;
	status: string;
	task: string;
	who: string;
}

// Every task of every maintenance plan, whatever its date, each with its open (draft) log when there is one. A task
// with no log yet still shows: recording the visit opens its log. Cancelled tasks and ended ones are left out.
export async function openLogs(): Promise<OpenLog[]> {
	const [planPage, logPage] = await Promise.all([
		pageMasters("Asset Maintenance", { limit: 200 }),
		pageDocuments("Asset Maintenance Log", { limit: 200 }),
	]);
	const plans = (
		await Promise.all(planPage.rows.map((row) => getMaster("Asset Maintenance", row.id).catch(() => null)))
	).filter((plan) => plan !== null);
	const drafts = (logPage.rows as LogRow[]).filter((r) => r.docstatus === 0);
	const logs = await Promise.all(drafts.map((r) => getDocument(r.doctype, r.name).catch(() => null)));
	const logByTask = new Map<string, { name: string; payload: Record<string, unknown> }>();
	for (const log of logs)
		if (log?.payload?.taskId)
			logByTask.set(String(log.payload.taskId), { name: log.name, payload: log.payload });

	const tasks = plans.flatMap((plan) =>
		((plan.tasks as (MaintenanceTask & Record<string, unknown>)[] | undefined) ?? []).map((task) => ({
			plan,
			task,
		})),
	);
	const [assets, users] = await Promise.all([
		optionsByIds(
			"Asset",
			plans.map((plan) => String(plan.assetId ?? "")),
		).catch(() => []),
		optionsByIds(
			"User",
			tasks.map(({ task }) => task.assignToId ?? ""),
		).catch(() => []),
	]);
	const assetName = new Map(assets.map((a) => [a.id, a.name]));
	const userName = new Map(users.map((u) => [u.id, u.name]));
	const today = new Date().toLocaleDateString("en-CA");

	return tasks
		.filter(
			({ task }) => task.maintenanceStatus !== "Cancelled" && !(task.endDate && String(task.endDate) < today),
		)
		.map(({ plan, task }) => {
			const log = logByTask.get(task.id);
			const due = String(log?.payload.dueDate ?? task.nextDueDate ?? task.startDate ?? "");
			return {
				key: task.id,
				name: log?.name ?? "",
				planId: plan.id,
				taskId: task.id,
				assetName: assetName.get(String(plan.assetId)) ?? String(plan.name ?? ""),
				due,
				status: due && due < today ? "Overdue" : String(log?.payload.maintenanceStatus ?? "Planned"),
				task: task.maintenanceTask,
				who: task.assignToId ? (userName.get(task.assignToId) ?? "") : "",
			};
		})
		.sort((a, b) => a.due.localeCompare(b.due));
}

// Record a visit: complete the task's open log, or open one for it first, then submit it.
export async function completeTask(
	task: OpenLog,
	completionDate: string,
	actionsPerformed: string,
	maintenanceStatus: "Completed" | "Cancelled" = "Completed",
) {
	const name = task.name || (await createDocument("Asset Maintenance Log")).name;
	await saveDraft("Asset Maintenance Log", name, {
		assetMaintenanceId: task.planId,
		taskId: task.taskId,
		maintenanceStatus,
		completionDate,
		actionsPerformed,
	});
	return submitDocument("Asset Maintenance Log", name);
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
	// Custom field values (Customize Form).
	custom?: Record<string, unknown>;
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

// Assets by the employee they are assigned to (custodian), for the Employees list. The list route does not carry the
// custodian, so each asset is read (the first 200, kept for a minute).
let byCustodian: { at: number; value: Promise<Map<string, string>> } | null = null;
export function assetsByCustodian(): Promise<Map<string, string>> {
	if (byCustodian && Date.now() - byCustodian.at < 60_000) return byCustodian.value;
	const value = (async () => {
		const page = await pageDocuments("Asset", { limit: 200 });
		const docs = await Promise.all(page.rows.map((row) => getDocument("Asset", row.name).catch(() => null)));
		const map = new Map<string, string[]>();
		for (const doc of docs) {
			const who = String(doc?.payload?.custodianId ?? "");
			if (!doc || !who || doc.docstatus === 2) continue;
			map.set(who, [...(map.get(who) ?? []), String(doc.payload?.assetName ?? doc.name)]);
		}
		return new Map([...map].map(([who, names]) => [who, names.join(", ")]));
	})();
	byCustodian = { at: Date.now(), value };
	return value;
}
