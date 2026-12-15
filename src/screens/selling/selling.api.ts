import {
	createDocument,
	getDocument,
	saveDraft,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { getMaster, optionsByIds } from "../../modules/masters/masters.api";
import type { ChipTone } from "../../components/morep/MStatusChip.vue";

// Selling screens' calls: the generic document routes (src/modules/documents) plus small readers for what the
// screens show beside a document. Amounts stay decimal strings.

export interface DocLine {
	id: string;
	itemId: string;
	qty: string;
	rate: string | null;
	amount: string;
	warehouseId: string | null;
	discountPercentage?: string | null;
	returnAgainstItemId?: string | null;
}
export interface SellingPayload {
	customerId: string;
	currency: string;
	netTotal: string;
	totalTaxesAndCharges: string;
	grandTotal: string;
	status: string;
	transactionDate?: string;
	validTill?: string | null;
	deliveryDate?: string;
	postingDate?: string;
	dueDate?: string | null;
	approvalState?: string | null;
	onHold?: boolean;
	perDelivered?: string | number;
	isReturn?: boolean;
	returnAgainstId?: string | null;
	outstandingAmount?: string;
	items: DocLine[];
}
export interface SellingDoc extends Omit<DocumentRow, "payload"> {
	updatedAt: string;
	payload: SellingPayload;
}

export const loadDoc = (doctype: string, name: string) =>
	getDocument(doctype, name) as unknown as Promise<SellingDoc>;

// A document is created empty on its first save, so opening a form never leaves a stray draft behind.
export async function saveDoc(
	doctype: string,
	name: string | null,
	body: Record<string, unknown>,
): Promise<SellingDoc> {
	const target = name ?? (await createDocument(doctype)).name;
	await saveDraft(doctype, target, body);
	return loadDoc(doctype, target);
}

export async function nameOf(doctype: "Customer" | "Item", id: string | null | undefined): Promise<string> {
	if (!id) return "";
	return (await optionsByIds(doctype, [id]))[0]?.name ?? "";
}
export async function namesOf(doctype: "Customer" | "Item", ids: string[]): Promise<Record<string, string>> {
	return Object.fromEntries((await optionsByIds(doctype, ids)).map((o) => [o.id, o.name]));
}

export interface CustomerCard {
	creditLimit: string | null;
	paymentTerms: string | null;
}
export async function customerCard(customerId: string): Promise<CustomerCard> {
	const c = (await getMaster("Customer", customerId)) as Record<string, unknown>;
	return {
		creditLimit: (c.creditLimit as string | null) ?? null,
		paymentTerms: (c.paymentTermsTemplate as string | null) ?? null,
	};
}

export function chipFor(status: string): { tone: ChipTone; label: string } {
	const tones: Record<string, ChipTone> = {
		Draft: "neutral",
		Open: "info",
		"Pending Approval": "waiting",
		Rejected: "danger",
		"On Hold": "warning",
		Overdue: "danger",
		Cancelled: "danger",
		Expired: "warning",
		Paid: "success",
		Completed: "success",
		Ordered: "success",
		"Credit Note Issued": "success",
	};
	return { tone: tones[status] ?? "info", label: status === "Draft" ? "Not sent yet" : status };
}
