import type { IconName } from "../../components/morep/icons";
import type { Resource } from "../../shared";

// The persona homes (Figma page 06, HOME.1–14). A tile is live when the API can give its exact figure
// (`live`), otherwise it shows the design's sample figure behind the `homeSampleTiles` flag (api-gaps.md).
export interface HomeTile {
	label: string;
	definition: string;
	to: string;
	resource?: Resource;
	live?: { doctype: string; docstatus: 0 | 1 | 2 };
	sample: { value: string; change?: string; refresh: string };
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
				label: "Failed background jobs",
				definition: "Scheduled jobs that ended with an error in the last 24 h.",
				to: "/app/settings/activity",
				sample: { value: "2", change: "Down 3 since yesterday", refresh: "Updated 09:40 · Owner Marc" },
			},
			{
				label: "People without a role",
				definition: "Enabled users with no role assigned.",
				to: "/app/settings/people",
				sample: { value: "1", change: "New: Liam O.", refresh: "Updated 09:40" },
			},
			{
				label: "Open data checks",
				definition: "Migration and data-quality checks not yet passed.",
				to: "/app/settings/data-check",
				sample: { value: "4", refresh: "Updated 08:00" },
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
				label: "Cash available today",
				definition: "Bank balances (RBC Operating + TD USD in CA$) less approved unpaid payments.",
				to: "/app/finance/bank-matching",
				sample: {
					value: "CA$482,310.00",
					change: "Up CA$12,400 since yesterday",
					refresh: "Updated 09:42 · 2 accounts · Owner Claire",
				},
			},
			{
				label: "Overdue from customers",
				definition: "Receivable past due date, all currencies in CA$.",
				to: "/app/finance/collect",
				sample: { value: "CA$48,310.00", change: "4 customers", refresh: "Updated 09:40" },
			},
			{
				label: "December close",
				definition: "Steps done in the close checklist.",
				to: "/app/finance/close",
				sample: { value: "7 of 10", change: "Target 7 Jan 2027", refresh: "Updated 09:40" },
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
				sample: { value: "7", change: "2 need you", refresh: "Updated 09:40" },
			},
			{
				label: "Bank lines to match",
				definition: "RBC Operating to 15 Dec 2026.",
				to: "/app/finance/bank-matching",
				sample: { value: "14", change: "9 suggested", refresh: "Updated 08:02" },
			},
			{
				label: "Due this week",
				definition: "Supplier invoices due by 15 Jan 2027.",
				to: "/app/finance/pay-suppliers",
				sample: { value: "CA$17,157.47", change: "5 invoices", refresh: "Updated 09:40" },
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
				label: "Waiting on you",
				definition: "Approvals assigned to you or delegated to you.",
				to: "/app/home/approvals",
				sample: { value: "3", change: "Oldest 1 day", refresh: "Updated 09:40" },
			},
			{
				label: "Approved this month",
				definition: "Requests and orders you approved in Dec 2026.",
				to: "/app/home/approvals",
				resource: "buying",
				sample: { value: "CA$84,220.00", change: "22 items", refresh: "Updated 09:40" },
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
				sample: { value: "6", change: "CA$15,312.50", refresh: "Updated 09:40" },
			},
			{
				label: "Late deliveries",
				definition: "Open orders past their delivery date.",
				to: "/app/buying/purchase-orders",
				sample: { value: "3", change: "1 more than last week", refresh: "Updated 09:40" },
			},
			{
				label: "Quotes due today",
				definition: "Supplier quote deadlines today.",
				to: "/app/buying/supplier-quotes",
				sample: { value: "2", change: "RFQ-2026-0031", refresh: "Updated 09:40" },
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
				label: "Arriving today",
				definition: "Purchase orders due today at your warehouses.",
				to: "/app/stock/arriving",
				sample: { value: "4", change: "1 late", refresh: "Updated 07:00" },
			},
			{
				label: "To pick",
				definition: "Released pick lists for today.",
				to: "/app/stock/pick",
				sample: { value: "6 orders", change: "2 urgent", refresh: "Updated 07:00" },
			},
			{
				label: "Below reorder level",
				definition: "Items under reorder level, projected quantity.",
				to: "/app/stock/reorder",
				sample: { value: "5", refresh: "Updated 06:00" },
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
				definition: "Quotes sent, not won or lost, valid today.",
				to: "/app/sales/quotes",
				sample: { value: "9", change: "CA$212,400.00", refresh: "Updated 09:40" },
			},
			{
				label: "Orders blocked",
				definition: "My orders waiting on credit or stock.",
				to: "/app/sales/orders",
				sample: { value: "1", change: "Maple Ridge (credit)", refresh: "Updated 09:40" },
			},
			{
				label: "Won this month",
				definition: "Confirmed sales orders Dec 2026, before tax.",
				to: "/app/sales/orders",
				sample: { value: "CA$148,900.00", change: "62% of target", refresh: "Updated 09:40" },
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
				label: "Team sales, December",
				definition: "Confirmed sales orders before tax, team Ontario.",
				to: "/app/sales/orders",
				sample: {
					value: "CA$412,800.00",
					change: "71% of CA$580,000 target",
					refresh: "Updated 09:40 · 3 people",
				},
			},
			{
				label: "Ready to invoice",
				definition: "Dispatched, not invoiced.",
				to: "/app/sales/ready-to-invoice",
				sample: { value: "5", change: "oldest 12 Dec 2026", refresh: "Updated 09:40" },
			},
			{
				label: "Discounts waiting",
				definition: "Quotes above 10% discount waiting on you.",
				to: "/app/home/approvals",
				sample: { value: "2", refresh: "Updated 09:40" },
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
				label: "Projects at risk",
				definition: "Projects with cost > 90% of budget or late tasks.",
				to: "/app/projects",
				sample: { value: "2", change: "Vaughan townhomes, Oakville reno", refresh: "Updated 09:40" },
			},
			{
				label: "Time to approve",
				definition: "Time entries submitted this week.",
				to: "/app/projects/time/approve",

				sample: { value: "38 h", change: "6 people", refresh: "Updated 09:40" },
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
				label: "Jobs today",
				definition: "Job cards scheduled for today, line 1.",
				to: "/app/production/job-cards",
				sample: { value: "7", change: "2 started", refresh: "Updated 06:00" },
			},
			{
				label: "Waiting for material",
				definition: "Work orders with material not transferred.",
				to: "/app/production/work-orders",
				sample: { value: "1", change: "WO-2026-00091", refresh: "Updated 06:00" },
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
				label: "My jobs today",
				definition: "Job cards assigned to Tom today.",
				to: "/app/production/job-cards",
				sample: { value: "3", change: "1 in progress", refresh: "Updated 06:00" },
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
		tiles: [],
		waiting: [],
		today: [
			{ text: "Cement delivery due 09:00 at Gate 2", state: "Today", icon: "truck" },
			{ text: "My request MR-2026-00412", state: "Approved", icon: "doc" },
			{ text: "Log today’s time (8 h planned)", icon: "clock" },
		],
	},
	"HOME.13": {
		primary: { label: "Scan", to: "/app/stock/receive" },
		tiles: [],
		waiting: [],
		today: [
			{ text: "Count aisle C (38 bins)", state: "Assigned", icon: "stock" },
			{ text: "Move 60 rebar to Vaughan site", state: "To do", icon: "truck" },
			{ text: "Receipts today: 4", icon: "doc" },
		],
	},
	"HOME.14": {
		primary: { label: "Report a stop", to: "/app/production/stops/new" },
		tiles: [],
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
