import { pageDocuments, submitDocument, type DocumentRow } from "../../modules/documents/documents.api";

// One thing that waits on the person. No approvals/workflow API exists yet (api-gaps.md, ## inbox), so the only
// real items are draft documents awaiting submit; the design's other items are sample data behind the `inbox` flag.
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
	overLimit?: boolean;
	sendTo?: string;
	approveLabel: string;
	rejectLabel: string;
	openLabel: string;
	openTo?: string;
	real?: { doctype: string; name: string };
}

export const DRAFT_DOCTYPES = ["Purchase Order", "Sales Order"] as const;

export function draftToItem(row: DocumentRow): InboxItem {
	const doctype = row.doctype;
	return {
		id: `${doctype}/${row.name}`,
		kind: doctype,
		reference: row.name,
		amount: row.grandTotal ?? undefined,
		currency: row.currency ?? undefined,
		title: row.supplier ? `${doctype} for ${row.supplier}` : `${doctype} not submitted yet`,
		meta: "Draft, waiting for you to submit it",
		approveLabel: "Submit",
		rejectLabel: "Leave as draft",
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

export const submitDraft = (item: InboxItem) => submitDocument(item.real!.doctype, item.real!.name);

// The design's sample items (Figma 20:5), shown only with the `inbox` flag.
export const SAMPLE_ITEMS: InboxItem[] = [
	{
		id: "sample-mr-412",
		kind: "Purchase request",
		reference: "MR-2026-00412",
		amount: "CA$5,650.00",
		title: "120 bags Portland cement for Vaughan site",
		meta: "Aisha · 7 Dec 2026, 08:14 · waiting 1 day",
		budget: "Budget left after this: CA$14,350.00 of CA$20,000.00",
		flag: { tone: "warning", label: "Needed 9 Dec 2026" },
		approveLabel: "Approve",
		rejectLabel: "Reject",
		openLabel: "Open request",
	},
	{
		id: "sample-po-143",
		kind: "Purchase order",
		reference: "PO-2026-00143",
		amount: "CA$31,500.00",
		title: "Excavator rental, 3 weeks — Vaughan site",
		meta: "Sophie · 9 Dec 2026, 11:20",
		flag: { tone: "danger", label: "Over your limit (CA$25,000)" },
		overLimit: true,
		sendTo: "Claire",
		approveLabel: "Approve",
		rejectLabel: "Reject",
		openLabel: "Open order",
	},
	{
		id: "sample-time-week",
		kind: "Time",
		reference: "Week of 7 Dec 2026",
		amount: "38 h",
		title: "Site crew time, Vaughan townhomes (6 people)",
		meta: "Olivia · 9 Dec 2026, 07:30 · delegated from Olivia",
		approveLabel: "Approve",
		rejectLabel: "Return",
		openLabel: "Open time",
	},
];

export const SAMPLE_AUTHORITY = [
	{ label: "Purchase requests", value: "up to CA$25,000.00" },
	{ label: "Purchase orders", value: "up to CA$25,000.00" },
	{ label: "Time", value: "Vaughan projects" },
	{ label: "Delegated to you", value: "Olivia, 8–12 Dec 2026" },
];
