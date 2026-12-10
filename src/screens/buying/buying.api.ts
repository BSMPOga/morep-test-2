import {
	createDocument,
	documentAction,
	getDocument,
	makeFrom,
	pageDocuments,
	saveDraft,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import type { ChipTone } from "../../components/morep/MStatusChip.vue";

export type Row = DocumentRow & Record<string, unknown>;

// Statuses as chips (computed by the API, never editable).
export function statusTone(status: string | undefined): ChipTone {
	switch (status) {
		case "Cancelled":
		case "Overdue":
		case "Rejected":
			return "danger";
		case "Completed":
		case "Paid":
		case "Received":
		case "Ordered":
		case "Approved":
			return "success";
		case "Pending Approval":
		case "Pending":
		case "To Receive and Bill":
		case "To Bill":
		case "To Receive":
		case "On Hold":
		case "Unpaid":
			return "waiting";
		case "Submitted":
		case "Return":
			return "info";
		default:
			return "neutral";
	}
}

// Material Requests the purchasing team can still turn into orders: submitted, for purchase, not yet ordered.
export async function readyToOrder(): Promise<Row[]> {
	const page = await pageDocuments("Material Request", { limit: 100, docstatus: 1 });
	return (page.rows as Row[]).filter((r) => r.purpose === "Purchase" && r.status === "Pending");
}

export async function myRequests(): Promise<{ rows: Row[]; total: number }> {
	const page = await pageDocuments("Material Request", { limit: 50 });
	return { rows: page.rows as Row[], total: page.total };
}

// A purchase request is a submitted Material Request of type Purchase. Held back: the approval step (CAP-05/10).
export async function sendPurchaseRequest(body: Record<string, unknown>) {
	const draft = await createDocument("Material Request");
	await saveDraft("Material Request", draft.name, body);
	return submitDocument("Material Request", draft.name);
}

export const draftOrderFromRequest = (request: string) =>
	makeFrom("Purchase Order", "Material Request", request);
export const orderFromQuotation = (quotation: string) =>
	makeFrom("Purchase Order", "Supplier Quotation", quotation);

export async function savePurchaseOrder(name: string | null, body: Record<string, unknown>) {
	const target = name ?? (await createDocument("Purchase Order")).name;
	return saveDraft("Purchase Order", target, body);
}

export const requestApproval = (name: string) => documentAction("Purchase Order", name, "request-approval");
export const approveOrder = (name: string) => documentAction("Purchase Order", name, "approve");
export const rejectOrder = (name: string) => documentAction("Purchase Order", name, "reject");
export const getOrder = (name: string) => getDocument("Purchase Order", name);
export const openQuotations = async () =>
	((await pageDocuments("Supplier Quotation", { limit: 50, docstatus: 1 })).rows as Row[]).filter(
		(r) => r.status === "Submitted",
	);

// A debit note: a draft made from a submitted invoice, then submitted to book the credit.
export const debitNoteFrom = (invoice: string) => makeFrom("Purchase Invoice", "Purchase Invoice", invoice);
export const bookCredit = (name: string) => submitDocument("Purchase Invoice", name);
export const getInvoice = (name: string) => getDocument("Purchase Invoice", name);
