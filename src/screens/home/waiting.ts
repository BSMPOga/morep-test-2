import { ref } from "vue";
import {
	documentAction,
	pageDocuments,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { can } from "../../modules/access/access";
import { formatDate, formatMoney } from "../../shared/format";
import type { Resource } from "../../shared";

// What is really waiting on the signed-in person: orders sent for their approval, and sales order drafts to submit.
// Oldest first, so anything overdue is on top. Shared with the top bar's bell (its count).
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
const ORDERS: { doctype: string; resource: Resource; party: string }[] = [
	{ doctype: "Purchase Order", resource: "buying", party: "supplier" },
	{ doctype: "Sales Order", resource: "selling", party: "customer" },
];
const DAY = 86_400_000;
const daysWaiting = (row: DocumentRow) => Math.floor((Date.now() - Date.parse(row.createdAt)) / DAY);
const since = (row: DocumentRow) => {
	const days = daysWaiting(row);
	return days < 1 ? "today" : `${days} day${days === 1 ? "" : "s"}`;
};
const partyOf = (row: DocumentRow, key: string) =>
	(row.supplier ??
		(row.payload?.[key] as string | undefined) ??
		(row.payload?.[`${key}Name`] as string | undefined)) ||
	null;

export const waitingCount = ref(0);

export async function loadWaiting(): Promise<WaitingItem[]> {
	const items: (WaitingItem & { age: number })[] = [];
	for (const order of ORDERS) {
		if (!can(order.resource, "read")) continue;
		const rows = (await pageDocuments(order.doctype, { docstatus: 0, limit: 200, order: "oldest" })).rows;
		for (const row of rows) {
			const pending = row.status === "Pending Approval";
			if (
				pending
					? !can(order.resource, "approve")
					: order.doctype !== "Sales Order" || !can("selling", "submit")
			)
				continue;
			const party = partyOf(row, order.party);
			const age = daysWaiting(row);
			items.push({
				key: `${order.doctype}/${row.name}`,
				age,
				kind: `${pending ? "Approval" : "Draft"} · ${order.doctype} ${row.name}`,
				title: pending
					? `Approve ${order.doctype.toLowerCase()}${party ? ` for ${party}` : ""}`
					: `Submit ${order.doctype.toLowerCase()}${party ? ` for ${party}` : ""}`,
				meta: `Created ${formatDate(row.createdAt)} · waiting ${since(row)}`,
				amount: row.grandTotal ? formatMoney(row.grandTotal) : undefined,
				overdue: age >= 3,
				to: `/app/r/${encodeURIComponent(order.doctype)}/${encodeURIComponent(row.name)}`,
				actions: pending
					? [
							{ label: "Approve", run: () => documentAction(order.doctype, row.name, "approve") },
							{ label: "Reject", run: () => documentAction(order.doctype, row.name, "reject") },
						]
					: [{ label: "Submit", run: () => submitDocument(order.doctype, row.name) }],
			});
		}
	}
	items.sort((a, b) => b.age - a.age);
	waitingCount.value = items.length;
	return items;
}
