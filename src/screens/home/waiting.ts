import { ref } from "vue";
import {
	applyWorkflow,
	getDocument,
	getWorkflow,
	pageDocuments,
	pendingWorkflow,
	submitDocument,
	type DocumentRow,
	type WorkflowPending,
} from "../../modules/documents/documents.api";
import { can } from "../../modules/access/access";
import { recordLink } from "../../shell/links";
import { formatDate, formatMoney } from "../../shared/format";

// What is really waiting on the signed-in person: documents a workflow has put before one of their roles (with the
// workflow's own actions), and sales order drafts to submit. Oldest first, so anything overdue is on top.
export interface WaitingItem {
	key: string;
	kind: string;
	title: string;
	meta: string;
	amount?: string;
	overdue: boolean;
	to: string;
	actions: { label: string; run: () => Promise<unknown> }[];
}
const DAY = 86_400_000;
const MAX_APPROVALS = 20;
const ageOf = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / DAY);
const waited = (days: number) => (days < 1 ? "today" : `${days} day${days === 1 ? "" : "s"}`);
const partyOf = (row: DocumentRow | null) => {
	const p = row?.payload ?? {};
	return (row?.supplier ?? p.supplierName ?? p.customerName ?? p.supplier ?? p.customer ?? null) as
		string | null;
};
const amountOf = (row: DocumentRow | null) => {
	const total = row?.grandTotal ?? (row?.payload?.grandTotal as string | undefined);
	return total
		? formatMoney(String(total), row?.currency ?? (row?.payload?.currency as string | undefined))
		: undefined;
};

export const waitingCount = ref(0);

async function approvalItem(pending: WorkflowPending): Promise<WaitingItem & { age: number }> {
	const [doc, flow] = await Promise.all([
		getDocument(pending.doctype, pending.name).catch(() => null),
		getWorkflow(pending.doctype, pending.name).catch(() => null),
	]);
	const age = ageOf(pending.since);
	const party = partyOf(doc);
	return {
		key: `${pending.doctype}/${pending.name}`,
		age,
		kind: `${pending.state} · ${pending.doctype} ${pending.name}`,
		title: `${pending.doctype}${party ? ` for ${party}` : ""} is waiting on you`,
		meta: `In ${pending.state} since ${formatDate(pending.since)} · waiting ${waited(age)}`,
		amount: amountOf(doc),
		overdue: age >= 3,
		to: recordLink(pending.doctype, pending.name, "/app"),
		actions: (flow?.actions ?? []).map((option) => ({
			label: option.action,
			run: () => applyWorkflow(pending.doctype, pending.name, option.action),
		})),
	};
}

async function draftItems(skip: Set<string>): Promise<(WaitingItem & { age: number })[]> {
	if (!can("selling", "read") || !can("selling", "submit")) return [];
	const rows = (await pageDocuments("Sales Order", { docstatus: 0, limit: 200, order: "oldest" })).rows;
	return rows
		.filter((row) => !row.workflowState && !skip.has(`Sales Order/${row.name}`))
		.map((row) => {
			const age = ageOf(row.createdAt);
			const party = partyOf(row);
			return {
				key: `Sales Order/${row.name}`,
				age,
				kind: `Draft · Sales Order ${row.name}`,
				title: `Submit sales order${party ? ` for ${party}` : ""}`,
				meta: `Created ${formatDate(row.createdAt)} · waiting ${waited(age)}`,
				amount: amountOf(row),
				overdue: age >= 3,
				to: recordLink("Sales Order", row.name, "/app"),
				actions: [{ label: "Submit", run: () => submitDocument("Sales Order", row.name) }],
			};
		});
}

export async function loadWaiting(): Promise<WaitingItem[]> {
	const pending = await pendingWorkflow().catch(() => [] as WorkflowPending[]);
	const approvals = await Promise.all(
		[...pending]
			.sort((a, b) => a.since.localeCompare(b.since))
			.slice(0, MAX_APPROVALS)
			.map(approvalItem),
	);
	const drafts = await draftItems(new Set(approvals.map((item) => item.key))).catch(() => []);
	const items = [...approvals, ...drafts].sort((a, b) => b.age - a.age);
	waitingCount.value = pending.length + drafts.length;
	return items;
}
