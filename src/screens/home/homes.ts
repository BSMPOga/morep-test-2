import type { IconName } from "../../components/morep/icons";
import type { Resource } from "../../shared";
import { pageDocuments } from "../../modules/documents/documents.api";
import { pageUsers } from "../../pages/users/users.api";
import { myRequests, readyToOrder } from "../buying/buying.api";

const usersWithoutRole = async () =>
	(await pageUsers({ limit: 500 })).rows.filter((u) => !u.roles.length).length;
const usersTotal = async () => (await pageUsers({ limit: 1 })).total;
const unmatchedBank = async () =>
	(await pageDocuments("Bank Transaction", { docstatus: 1, limit: 500 })).rows.filter(
		(r) => r.status === "Unreconciled",
	).length;
const ordersPendingApproval = async () =>
	(await pageDocuments("Purchase Order", { docstatus: 0, limit: 500 })).rows.filter(
		(r) => r.status === "Pending Approval",
	).length;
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
export interface HomeWaiting {
	kind: string;
	resource?: Resource;
	amount?: string;
	title: string;
	meta: string;
	budget?: string;
	flag?: string;
	flagTone?: "warning" | "danger" | "success" | "info" | "waiting" | "neutral";
	actions: string[];
	open: string;
}
export interface HomeToday {
	text: string;
	resource?: Resource;
	state?: string;
	icon?: IconName;
}
export interface HomeConfig {
	primary: { label: string; to: string };
	inboxCount?: number;
	tiles: HomeTile[];
	waiting: HomeWaiting[];
	today?: HomeToday[];
	todayAction?: { label: string; to: string };
}
const inbox = { label: "Inbox", to: "/app/home/approvals" };

export const HOMES: Record<string, HomeConfig> = {
	"HOME.1": {
		primary: inbox,
		inboxCount: 1,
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
		waiting: [
			{
				kind: "Access request · Liam O.",
				title: "Add role Stock User for Liam (new warehouse hire)",
				meta: "Asked by Jordan · 9 Dec 2026, 08:02 · waiting on you since 9 Dec 2026",
				actions: ["Grant", "Decline"],
				open: "Open request",
			},
		],
	},
	"HOME.2": {
		primary: inbox,
		inboxCount: 2,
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
		waiting: [
			{
				kind: "Payment run · PORD-2026-0012",
				resource: "accounts",
				amount: "CA$23,888.57",
				title: "Approve payment run for 8 Jan 2027 (4 payments + 1 wire)",
				meta: "Prepared by Emily · 11 Dec 2026, 14:12",
				budget: "Within your limit CA$250,000.00",
				actions: ["Approve", "Send back"],
				open: "Open run",
			},
			{
				kind: "Price difference · PINV-2026-00507",
				resource: "accounts",
				amount: "CA$45.60",
				title: "Lakeshore cement 0.9% over PO (tolerance 0.5%)",
				meta: "From Emily · 11 Dec 2026, 09:58",
				flag: "Exception",
				flagTone: "warning",
				actions: ["Approve", "Reject"],
				open: "Open invoice",
			},
		],
	},
	"HOME.3": {
		primary: inbox,
		inboxCount: 1,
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
		waiting: [
			{
				kind: "Returned to you · PINV-2026-00498",
				resource: "accounts",
				amount: "CA$1,212.00",
				title: "Claire asked: is this a duplicate of INV-88102?",
				meta: "Claire · 10 Dec 2026, 16:40",
				actions: ["Reply"],
				open: "Open invoice",
			},
		],
	},
	"HOME.4": {
		primary: inbox,
		inboxCount: 2,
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
		waiting: [
			{
				kind: "Purchase request · MR-2026-00412",
				resource: "buying",
				amount: "CA$5,650.00",
				title: "120 bags Portland cement for Vaughan site",
				meta: "Raised by Aisha · 7 Dec 2026, 08:14",
				budget: "Budget left after this: CA$14,350.00 of CA$20,000.00",
				flag: "Needed 9 Dec 2026",
				flagTone: "warning",
				actions: ["Approve", "Reject"],
				open: "Open request",
			},
			{
				kind: "Purchase order · PO-2026-00143",
				resource: "buying",
				amount: "CA$31,500.00",
				title: "Excavator rental, 3 weeks — Vaughan site",
				meta: "Sophie · 9 Dec 2026, 11:20",
				flag: "Over your limit",
				flagTone: "danger",
				actions: ["Send to Claire", "Reject"],
				open: "Open order",
			},
		],
	},
	"HOME.5": {
		primary: inbox,
		inboxCount: 1,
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
		waiting: [
			{
				kind: "Supplier · Great Lakes Fasteners",
				title: "Bank change waiting on Claire; 1 invoice held",
				meta: "Since 10 Dec 2026, 16:52",
				flag: "Held",
				flagTone: "danger",
				actions: [],
				open: "Open supplier",
			},
		],
	},
	"HOME.6": {
		primary: inbox,
		inboxCount: 1,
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
		waiting: [
			{
				kind: "Stock count · MAT-RECO-2026-00031",
				resource: "stock",
				amount: "−CA$785.40",
				title: "Approve count variance, aisle C (counted by Liam)",
				meta: "Liam · 12 Dec 2026, 17:10",
				actions: ["Approve", "Recount"],
				open: "Open count",
			},
		],
	},
	"HOME.7": {
		primary: inbox,
		inboxCount: 1,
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
		waiting: [
			{
				kind: "Sales order · SO-2026-00377",
				resource: "selling",
				amount: "CA$29,922.40",
				title: "Waiting on Claire for credit bypass",
				meta: "Since 9 Dec 2026, 10:06",
				flag: "Waiting on Claire",
				flagTone: "waiting",
				actions: ["Send a reminder"],
				open: "Open order",
			},
		],
	},
	"HOME.8": {
		primary: inbox,
		inboxCount: 2,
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
		waiting: [
			{
				kind: "Quote discount · QTN-2026-00230",
				resource: "selling",
				amount: "CA$18,240.00",
				title: "12% discount for Northwind Property Mgmt",
				meta: "Daniel · 9 Dec 2026, 08:50",
				flag: "Above 10%",
				flagTone: "warning",
				actions: ["Approve", "Reject"],
				open: "Open quote",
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
		waiting: [],
		today: [
			{ text: "Approve time for week of 7 Dec 2026 (6 people, 38 h)", state: "Waiting on you" },
			{ text: "Vaughan townhomes: materials 115% of budget", state: "Over" },
			{ text: "Bill Oakville reno milestone 2 (CA$24,000.00)", resource: "projects", state: "Ready" },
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
		waiting: [],
		today: [
			{ text: "WO-2026-00091 Frame kits × 12 · Cut and weld", state: "Next" },
			{ text: "Material short: 24 m steel stud for WO-2026-00093", state: "Blocked" },
			{ text: "Tom on welding station 2" },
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
		waiting: [],
		today: [
			{ text: "JC-2026-00412 Weld frame kits, 12 pcs · started 07:10", state: "In progress" },
			{ text: "JC-2026-00415 Paint, 12 pcs · after weld", state: "Next" },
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
		waiting: [],
		today: [
			{ text: "Cement delivery due 09:00 at Gate 2", state: "Today", icon: "truck" },
			{ text: "My request MR-2026-00412", state: "Approved", icon: "doc" },
			{ text: "Log today’s time (8 h planned)", icon: "clock" },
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
		waiting: [],
		today: [
			{ text: "Count aisle C (38 bins)", state: "Assigned", icon: "stock" },
			{ text: "Move 60 rebar to Vaughan site", state: "To do", icon: "truck" },
			{ text: "Receipts today: 4", icon: "doc" },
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
		waiting: [],
		today: [
			{ text: "Forklift FL-02: monthly check due today", state: "Due", icon: "wrench" },
			{ text: "Welder W-2 stop reported by Tom 07:55", state: "Open", icon: "alert" },
			{ text: "Generator GEN-01 service 14 Dec 2026", icon: "calendar" },
		],
	},
};

export function greeting(now = new Date()): string {
	const h = now.getHours();
	return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
