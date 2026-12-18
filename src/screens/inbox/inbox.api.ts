import { pageDocuments, submitDocument, type DocumentRow } from "../../modules/documents/documents.api";

// Sales Order drafts the user can submit. Workflow approvals have their own page (WorkflowApprovals).
export interface InboxItem {
	id: string;
	kind: string;
	reference: string;
	amount?: string;
	currency?: string;
	title: string;
	meta: string;
	budget?: string;
	flag?: { tone: "warning" | "danger"; label: string };
	openLabel: string;
	openTo?: string;
	real?: { doctype: "Sales Order"; name: string };
}

// Purchase Orders use request-approval and approve on their own detail screen; they are not submit-to-inbox drafts.
export const DRAFT_DOCTYPES = ["Sales Order"] as const;

export function draftToItem(row: DocumentRow): InboxItem {
	if (row.doctype !== DRAFT_DOCTYPES[0]) throw new Error(`Unsupported inbox draft type: ${row.doctype}`);
	const doctype = row.doctype;
	return {
		id: `${doctype}/${row.name}`,
		kind: doctype,
		reference: row.name,
		amount: row.grandTotal ?? undefined,
		currency: row.currency ?? undefined,
		title: row.supplier ? `${doctype} for ${row.supplier}` : `${doctype} not submitted yet`,
		meta: "Draft, waiting for you to submit it",
		openLabel: "Open",
		openTo: `/app/r/${encodeURIComponent(doctype)}/${encodeURIComponent(row.name)}`,
		real: { doctype, name: row.name },
	};
}

export async function loadDrafts(): Promise<InboxItem[]> {
	const pages = await Promise.all(
		DRAFT_DOCTYPES.map((doctype) => pageDocuments(doctype, { limit: 20, docstatus: 0 })),
	);
	return pages.flatMap((page) => page.rows.map(draftToItem));
}

export function submitDraft(item: InboxItem) {
	if (!item.real) throw new Error("Only a real draft can be submitted.");
	return submitDocument(item.real.doctype, item.real.name);
}
