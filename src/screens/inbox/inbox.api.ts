import { can } from "../../modules/access/access";
import type { Resource } from "../../shared";
import { pageDocuments, submitDocument, type DocumentRow } from "../../modules/documents/documents.api";

// Drafts the user may submit, of every module they work in. Workflow approvals have their own page (WorkflowApprovals).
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
	real?: { doctype: DraftDoctype; name: string };
}

// Purchase Orders use request-approval and approve on their own detail screen; they are not submit-to-inbox drafts.
// Each draft type with the module whose submit right it needs.
export const DRAFT_MODULES = {
	"Sales Order": "selling",
	"Sales Invoice": "selling",
	"Delivery Note": "stock",
	"Purchase Receipt": "stock",
	"Purchase Invoice": "accounts",
	"Payment Entry": "accounts",
	"Journal Entry": "accounts",
} as const satisfies Record<string, Resource>;
export type DraftDoctype = keyof typeof DRAFT_MODULES;
export const DRAFT_DOCTYPES = Object.keys(DRAFT_MODULES) as DraftDoctype[];
export const canSubmitDraft = (doctype: DraftDoctype) => can(DRAFT_MODULES[doctype], "submit");

export function draftToItem(row: DocumentRow): InboxItem {
	if (!(row.doctype in DRAFT_MODULES)) throw new Error(`Unsupported inbox draft type: ${row.doctype}`);
	const doctype = row.doctype as DraftDoctype;
	const party = row.supplier ?? (row.payload?.customer as string | undefined) ?? null;
	return {
		id: `${doctype}/${row.name}`,
		kind: doctype,
		reference: row.name,
		amount: row.grandTotal ?? undefined,
		currency: row.currency ?? undefined,
		title: party ? `${doctype} for ${party}` : `${doctype} not submitted yet`,
		meta: "Draft, waiting for you to submit it",
		openLabel: "Open",
		openTo: `/app/r/${encodeURIComponent(doctype)}/${encodeURIComponent(row.name)}`,
		real: { doctype, name: row.name },
	};
}

export async function loadDrafts(): Promise<InboxItem[]> {
	const pages = await Promise.all(
		DRAFT_DOCTYPES.filter(canSubmitDraft).map((doctype) =>
			pageDocuments(doctype, { limit: 20, docstatus: 0 }).catch(() => ({ rows: [] as DocumentRow[] })),
		),
	);
	return pages.flatMap((page) => page.rows.map(draftToItem));
}

export function submitDraft(item: InboxItem) {
	if (!item.real) throw new Error("Only a real draft can be submitted.");
	return submitDocument(item.real.doctype, item.real.name);
}
