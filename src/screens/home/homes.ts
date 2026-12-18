import type { Resource } from "../../shared";
import { pageDocuments, pendingWorkflow } from "../../modules/documents/documents.api";
import { pageUsers } from "../../pages/users/users.api";
import { myRequests, readyToOrder } from "../buying/buying.api";

const usersWithoutRole = async () =>
	(await pageUsers({ limit: 500 })).rows.filter((u) => !u.roles.length).length;
const usersTotal = async () => (await pageUsers({ limit: 1 })).total;
const unmatchedBank = async () =>
	(await pageDocuments("Bank Transaction", { docstatus: 1, limit: 500 })).rows.filter(
		(r) => r.status === "Unreconciled",
	).length;
// Purchase orders a workflow has put before one of the user's roles.
const ordersPendingApproval = async () =>
	(await pendingWorkflow()).filter((row) => row.doctype === "Purchase Order").length;
const readyToOrderCount = async () => (await readyToOrder()).length;
const myRequestsCount = async () => (await myRequests()).total;

// The persona homes (Figma page 06, HOME.1–14). A tile is live when the API can give its exact figure
// (`live`); a figure the API cannot give is left off.
export interface HomeTile {
	label: string;
	definition: string;
	to: string;
	resource?: Resource;
	// Its figure from the API: a count of documents in a docstatus, or a count of its own.
	live: { doctype: string; docstatus: 0 | 1 | 2 } | { count: () => Promise<number> };
}
export interface HomeConfig {
	primary: { label: string; to: string };
	tiles: HomeTile[];
}
// The inbox is Approvals: what workflows put before the user's roles.
const inbox = { label: "Approvals", to: "/app/home/workflow-approvals" };

export const HOMES: Record<string, HomeConfig> = {
	"HOME.1": {
		primary: inbox,
		tiles: [
			{
				label: "People without a role",
				definition: "Users with no role assigned.",
				to: "/app/settings/people",
				live: { count: usersWithoutRole },
				resource: "core",
			},
			{
				label: "Users",
				definition: "Everyone who can sign in.",
				to: "/app/settings/users",
				live: { count: usersTotal },
				resource: "core",
			},
		],
	},
	"HOME.2": {
		primary: inbox,
		tiles: [
			{
				label: "Sales invoices to submit",
				definition: "Sales invoices saved as drafts.",
				to: "/app/finance/sales-invoices",
				live: { doctype: "Sales Invoice", docstatus: 0 },
			},
			{
				label: "Journals to post",
				definition: "Journal entries saved as drafts.",
				to: "/app/finance/journals",
				live: { doctype: "Journal Entry", docstatus: 0 },
			},
			{
				label: "Bank lines to match",
				definition: "Bank transactions not yet reconciled.",
				to: "/app/finance/bank-matching",
				live: { count: unmatchedBank },
			},
		],
	},
	"HOME.3": {
		primary: inbox,
		tiles: [
			{
				label: "Invoices to process",
				definition: "Supplier invoices received, not booked.",
				to: "/app/finance/supplier-invoices",
				live: { doctype: "Purchase Invoice", docstatus: 0 },
			},
			{
				label: "Bank lines to match",
				definition: "Bank transactions not yet reconciled.",
				to: "/app/finance/bank-matching",
				live: { count: unmatchedBank },
			},
		],
	},
	"HOME.4": {
		primary: inbox,
		tiles: [
			{
				label: "Orders waiting for approval",
				definition: "Purchase orders sent for your approval.",
				to: "/app/buying/purchase-orders",
				live: { count: ordersPendingApproval },
				resource: "buying",
			},
			{
				label: "Drafts to submit",
				definition: "Sales orders saved as drafts.",
				to: "/app/home/approvals",
				live: { doctype: "Sales Order", docstatus: 0 },
			},
		],
	},
	"HOME.5": {
		primary: inbox,
		tiles: [
			{
				label: "Ready to order",
				definition: "Approved purchase requests with no order yet.",
				to: "/app/buying/ready-to-order",
				live: { count: readyToOrderCount },
				resource: "buying",
			},
			{
				label: "Draft purchase orders",
				definition: "Purchase orders not sent yet.",
				to: "/app/buying/purchase-orders",
				live: { doctype: "Purchase Order", docstatus: 0 },
			},
			{
				label: "Supplier quotes to review",
				definition: "Supplier quotations saved as drafts.",
				to: "/app/buying/supplier-quotes",
				live: { doctype: "Supplier Quotation", docstatus: 0 },
			},
		],
	},
	"HOME.6": {
		primary: inbox,
		tiles: [
			{
				label: "Receipts to post",
				definition: "Goods received, receipt not posted.",
				to: "/app/stock/goods-received",
				live: { doctype: "Purchase Receipt", docstatus: 0 },
			},
			{
				label: "To pick",
				definition: "Pick lists not finished.",
				to: "/app/stock/pick",
				live: { doctype: "Pick List", docstatus: 0 },
			},
			{
				label: "Stock moves to post",
				definition: "Stock entries saved as drafts.",
				to: "/app/stock/move",
				live: { doctype: "Stock Entry", docstatus: 0 },
			},
		],
	},
	"HOME.7": {
		primary: inbox,
		tiles: [
			{
				label: "My open quotes",
				definition: "Quotations saved as drafts.",
				to: "/app/sales/quotes",
				live: { doctype: "Quotation", docstatus: 0 },
			},
			{
				label: "Orders to submit",
				definition: "Sales orders saved as drafts.",
				to: "/app/sales/orders",
				live: { doctype: "Sales Order", docstatus: 0 },
			},
		],
	},
	"HOME.8": {
		primary: inbox,
		tiles: [
			{
				label: "Open sales orders",
				definition: "Submitted sales orders.",
				to: "/app/sales/orders",
				live: { doctype: "Sales Order", docstatus: 1 },
			},
			{
				label: "Invoices to submit",
				definition: "Sales invoices saved as drafts.",
				to: "/app/finance/sales-invoices",
				live: { doctype: "Sales Invoice", docstatus: 0 },
			},
		],
	},
	"HOME.9": {
		primary: { label: "Approve time", to: "/app/projects/time/approve" },
		tiles: [
			{
				label: "Time to approve",
				definition: "Timesheets waiting to be submitted.",
				to: "/app/projects/time/approve",
				live: { doctype: "Timesheet", docstatus: 0 },
			},
			{
				label: "Expense claims to approve",
				definition: "Expense claims not yet approved.",
				to: "/app/projects/expense-claims",
				live: { doctype: "Expense Claim", docstatus: 0 },
			},
		],
	},
	"HOME.10": {
		primary: { label: "Start next job", to: "/app/production/shop-floor" },
		tiles: [
			{
				label: "Jobs open",
				definition: "Job cards not yet completed.",
				to: "/app/production/job-cards",
				live: { doctype: "Job Card", docstatus: 0 },
			},
			{
				label: "Work orders to release",
				definition: "Work orders saved as drafts.",
				to: "/app/production/plan",
				live: { doctype: "Work Order", docstatus: 0 },
			},
		],
	},
	"HOME.11": {
		primary: { label: "Record output", to: "/app/production/job-cards" },
		tiles: [
			{
				label: "My jobs open",
				definition: "Job cards not yet completed.",
				to: "/app/production/job-cards",
				live: { doctype: "Job Card", docstatus: 0 },
			},
		],
	},
	"HOME.12": {
		primary: { label: "Scan or ask for something", to: "/app/buying/requests/new" },
		tiles: [
			{
				label: "My requests",
				definition: "Purchase requests you sent.",
				to: "/app/home/my-requests",
				live: { count: myRequestsCount },
			},
		],
	},
	"HOME.13": {
		primary: { label: "Scan", to: "/app/stock/receive" },
		tiles: [
			{
				label: "Receipts to post",
				definition: "Goods received, receipt not posted.",
				to: "/app/stock/goods-received",
				live: { doctype: "Purchase Receipt", docstatus: 0 },
			},
			{
				label: "To pick",
				definition: "Pick lists not finished.",
				to: "/app/stock/pick",
				live: { doctype: "Pick List", docstatus: 0 },
			},
		],
	},
	"HOME.14": {
		primary: { label: "Report a stop", to: "/app/production/stops/new" },
		tiles: [
			{
				label: "Repairs open",
				definition: "Asset repairs not yet completed.",
				to: "/app/assets/repairs",
				live: { doctype: "Asset Repair", docstatus: 0 },
			},
			{
				label: "Maintenance to log",
				definition: "Maintenance logs not yet completed.",
				to: "/app/assets/maintenance-logs",
				live: { doctype: "Asset Maintenance Log", docstatus: 0 },
			},
		],
	},
};

export function greeting(now = new Date()): string {
	const h = now.getHours();
	return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
