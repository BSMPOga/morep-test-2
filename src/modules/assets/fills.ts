import { getDocument, pageDocuments, type DocumentRow } from "../documents/documents.api";
import type { MasterOption } from "../masters/masters.api";
import { optionsByIds } from "../masters/masters.api";
import { sum } from "../money/amounts";

// What a pick on an asset form fills in, read from the picked record as the classic desk does. A string is a reason
// the pick cannot be used: the form clears it and shows the reason under the field.
type Line = Record<string, unknown>;
export type Fill = Line | string;

// A link holds the document's id; documents are read by name, so look the name up first.
async function documentById(doctype: string, id: string): Promise<DocumentRow> {
	const page = await pageDocuments(doctype, { ids: [id], limit: 1 });
	const row = page.rows[0];
	if (!row) throw new Error("That record no longer exists. Pick another.");
	return getDocument(doctype, row.name);
}

// A movement row: the asset's current location and custodian, which the API checks the row against.
export async function movementRow(assetId: string): Promise<Fill> {
	const asset = (await documentById("Asset", assetId)).payload ?? {};
	return {
		sourceLocationId: asset.locationId ?? "",
		fromEmployeeId: asset.custodianId ?? "",
	};
}

// A capitalization builds into a draft asset marked composite. The picker lists only those (read once per form);
// the check on pick is the fallback when that list could not be read.
const compositeDrafts = new Set<string>();
let compositeLoaded = false;
export async function loadCompositeDrafts(): Promise<void> {
	const page = await pageDocuments("Asset", { docstatus: 0, limit: 200 });
	const docs = await Promise.all(
		page.rows.map((row) =>
			row.payload && "isCompositeAsset" in row.payload ? row : getDocument("Asset", row.name),
		),
	);
	compositeDrafts.clear();
	for (const doc of docs)
		if (doc.docstatus === 0 && doc.payload?.isCompositeAsset) compositeDrafts.add(doc.id);
	compositeLoaded = true;
}
export const isCompositeDraft = (option: MasterOption) => !compositeLoaded || compositeDrafts.has(option.id);

export async function capitalizationTarget(assetId: string): Promise<Fill> {
	const asset = await documentById("Asset", assetId);
	if (asset.docstatus === 0 && asset.payload?.isCompositeAsset) return {};
	return "Pick a draft asset marked as composite. This one is not.";
}

// A repair invoice row: the API takes the cost only from the invoice's non-stock rows and their expense account.
export async function repairInvoiceRow(invoiceId: string, line: Line): Promise<Fill> {
	const items =
		((await documentById("Purchase Invoice", invoiceId)).payload?.items as Line[] | undefined) ?? [];
	const options = await optionsByIds(
		"Item",
		items.map((row) => String(row.itemId ?? "")),
	);
	const stock = new Map(options.map((option) => [option.id, option.isStockItem]));
	const services = items.filter((row) => stock.get(String(row.itemId)) === false && row.expenseAccountId);
	if (!services.length) return "This invoice has no service (non-stock) item to take a repair cost from.";
	const accounts = services.map((row) => String(row.expenseAccountId));
	const account = accounts.includes(String(line.expenseAccountId ?? ""))
		? String(line.expenseAccountId)
		: accounts[0];
	const fill: Line = { expenseAccountId: account };
	if (!line.repairCost)
		fill.repairCost = sum(
			services.filter((row) => row.expenseAccountId === account).map((row) => String(row.amount ?? "0")),
		);
	return fill;
}
