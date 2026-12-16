import { apiRequest } from "../../api/client";
import { documentPayloadSchemas } from "../../shared/documents";
import { getDocument, pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";
import { optionsByIds } from "../../modules/masters/masters.api";

// Calls of the stock screens beyond the shared document helpers.

export type Payload = Record<string, unknown>;
export interface ItemRow {
	id?: string;
	itemId: string;
	qty: string;
	receivedQty?: string;
	warehouseId?: string | null;
	sWarehouseId?: string | null;
	tWarehouseId?: string | null;
	batchId?: string | null;
	[key: string]: unknown;
}

export const payloadOf = (doc: DocumentRow): Payload => doc.payload ?? {};
export const rowsOf = (doc: DocumentRow): ItemRow[] => (payloadOf(doc).items as ItemRow[] | undefined) ?? [];

// A purchase order still waiting for goods, with its due date and the lines left to receive.
export type Delivery = {
	id: string;
	name: string;
	supplier: string;
	lines: number;
	due: string;
	status: string;
};
export async function expectedDeliveries(): Promise<Delivery[]> {
	const page = await pageDocuments("Purchase Order", { limit: 100 });
	const open = page.rows.filter(
		(row) => row.docstatus === 1 && (row.status === "To Receive" || row.status === "To Receive and Bill"),
	);
	const docs = await Promise.all(open.map((row) => getDocument("Purchase Order", row.name)));
	return docs
		.map((doc) => ({
			id: doc.id,
			name: doc.name,
			supplier: String(open.find((row) => row.name === doc.name)?.supplier ?? ""),
			lines: rowsOf(doc).filter((row) => Number(row.qty) > Number(row.receivedQty ?? 0)).length,
			due: String(payloadOf(doc).scheduleDate ?? doc.createdAt.slice(0, 10)),
			status: doc.status ?? "",
		}))
		.filter((delivery) => delivery.lines > 0)
		.sort((a, b) => a.due.localeCompare(b.due));
}

// Names of setup records by id, for showing rows.
export async function namesOf(
	doctype: "Item" | "Warehouse" | "Batch" | "Supplier",
	ids: (string | null | undefined)[],
) {
	const found = await optionsByIds(
		doctype,
		ids.filter((id): id is string => !!id),
	);
	return new Map(found.map((option) => [option.id, option.name]));
}

// The body of a draft, checked against the same schema as the API; null when it fails.
export function checked(doctype: keyof typeof documentPayloadSchemas, body: Payload) {
	const parsed = documentPayloadSchemas[doctype].safeParse(body);
	return parsed.success ? (parsed.data as Payload) : null;
}

export type BalanceRow = {
	itemId: string;
	item: string;
	itemName: string;
	warehouseId: string;
	warehouse: string;
	balanceQty: string;
	valuationRate: string;
};
export const stockBalance = (warehouseId?: string, itemId?: string) => {
	const query = new URLSearchParams();
	if (warehouseId) query.set("warehouseId", warehouseId);
	if (itemId) query.set("itemId", itemId);
	return apiRequest<BalanceRow[]>(`/stock/balance?${query}`, { auth: true });
};

export type LedgerRow = {
	id: string;
	postingDate: string;
	voucherType: string;
	voucherNo: string;
	item: string;
	warehouse: string;
	batch: string | null;
	serialNos: string | null;
	actualQty: string;
	balanceQty: string;
};
export const stockLedger = (itemId?: string) =>
	apiRequest<LedgerRow[]>(`/stock/ledger${itemId ? `?${new URLSearchParams({ itemId })}` : ""}`, {
		auth: true,
	});

export type BatchRow = {
	batchId: string;
	batch: string;
	itemId: string;
	item: string;
	warehouse: string;
	expiryDate: string | null;
	qty: string;
};
export const batchBalances = () => apiRequest<BatchRow[]>("/stock/batches", { auth: true });
