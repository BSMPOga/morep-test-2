import type { Resource } from "../shared";
import type { IconName } from "../components/morep/icons";

// The Morep menu tree (Figma IA.4: module → group → job) and the rail (IA.2). URLs follow IA.5 as /app/<module>/<job>
// (see DECISIONS.md D-F01). A job whose screen isn't built yet still has a route: it opens the "Not available yet" shell.
export interface NavJob {
	label: string;
	to: string;
}
export interface NavGroup {
	label: string;
	jobs: NavJob[];
}
export interface NavModule {
	key: ModuleKey;
	label: string;
	icon: IconName;
	// Shown on the rail when the person can read any of these resources (the API enforces the rule itself).
	resources: Resource[] | "any";
	groups: NavGroup[];
}
export type ModuleKey =
	| "home"
	| "buying"
	| "stock"
	| "sales"
	| "finance"
	| "production"
	| "projects"
	| "assets"
	| "reports"
	| "settings";

const j = (label: string, to: string): NavJob => ({ label, to });
const g = (label: string, ...jobs: NavJob[]): NavGroup => ({ label, jobs });

export const MODULES: NavModule[] = [
	{
		key: "home",
		label: "Home",
		icon: "home",
		resources: "any",
		groups: [
			g(
				"Today",
				j("My work today", "/app/home"),
				// j("Needs attention", "/app/home/attention"),
				// j("Performance", "/app/home/performance"),
			),
			g("Me", j("My requests", "/app/home/my-requests"), j("Drafts to submit", "/app/home/approvals")),
		],
	},
	{
		key: "buying",
		label: "Buying",
		icon: "buy",
		resources: ["buying"],
		groups: [
			g(
				"Buy",
				j("Requests", "/app/buying/requests"),
				j("Ask suppliers for prices", "/app/buying/rfq"),
				j("Supplier quotes", "/app/buying/supplier-quotes"),
				j("Compare supplier quotes", "/app/buying/supplier-quotes/compare"),
				j("Purchase orders", "/app/buying/purchase-orders"),
				// j("Agreements", "/app/buying/agreements"),
			),
			g(
				"Receive and pay",
				j("Goods received", "/app/buying/goods-received"),
				j("Supplier invoices", "/app/finance/supplier-invoices"),
				// j("Pay suppliers", "/app/finance/pay-suppliers"),
				j("Landed costs", "/app/buying/landed-costs"),
			),
			g(
				"Suppliers",
				j("Suppliers", "/app/buying/suppliers"),
				j("Supplier onboarding", "/app/buying/supplier-onboarding"),
				// j("Supplier scores", "/app/buying/supplier-scores"),
				// j("Supplier portal", "/app/buying/supplier-portal"),
			),
		],
	},
	{
		key: "stock",
		label: "Stock",
		icon: "stock",
		resources: ["stock"],
		groups: [
			g(
				"Daily",
				j("Receive goods", "/app/stock/arriving"),
				j("Move stock", "/app/stock/move"),
				j("Stock count", "/app/stock/count"),
			),
			// Outgoing goods in the order they happen: pick, deliver (a draft note), pack against it, then ship.
			g(
				"Fulfilment",
				j("Pick list", "/app/stock/pick"),
				j("Delivery note", "/app/stock/note"),
				j("Packing slips", "/app/stock/slips"),
				j("Dispatch", "/app/stock/dispatch"),
			),
			g(
				"Tracking",
				// j("Reservations", "/app/stock/reservations"),
				// j("Reorder suggestions", "/app/stock/reorder"),
				j("Batch", "/app/stock/trace"),
				j("Serial", "/app/stock/serial"),
				// j("Valuation updates", "/app/stock/valuation-updates"),
			),
			g(
				"Quality",
				j("Quality inspections", "/app/stock/inspections"),
				j("Inspection templates", "/app/stock/inspections/template"),
				j("Inspection criteria", "/app/stock/inspections/criteria"),
			),
			g(
				"Reports",
				j("Stock overview", "/app/stock/overview"),
				j("Stock ledger", "/app/stock/ledger"),
				j("Stock ageing", "/app/stock/ageing"),
				j("Projected stock", "/app/stock/projected"),
			),
			g(
				"Setup",
				j("Items", "/app/stock/items"),
				j("Warehouses", "/app/stock/warehouses"),
				j("Price lists", "/app/stock/price-lists"),
				j("Putaway rules", "/app/stock/putaway-rules"),
			),
		],
	},
	{
		key: "sales",
		label: "Sales",
		icon: "sales",
		resources: ["selling"],
		groups: [
			g(
				"Sell",
				// j("Leads and opportunities", "/app/sales/pipeline"),
				j("Quotes", "/app/sales/quotes"),
				j("Sales orders", "/app/sales/orders"),
				// j("Point of sale", "/app/sales/pos"),
			),
			g(
				"Fulfil and bill",
				j("Dispatch", "/app/stock/dispatch"),
				// j("Customer invoices", "/app/sales/invoices"),
				j("Collect payments", "/app/finance/collect"),
				// j("Returns and credits", "/app/sales/returns"),
				// j("Reminders (dunning)", "/app/sales/dunning"),
			),
			g(
				"Customers",
				j("Customers", "/app/sales/customers"),
				j("Pricing rules", "/app/sales/pricing-rules"),
				// j("Contracts", "/app/sales/contracts"),
				// j("Support issues", "/app/sales/issues"),
			),
		],
	},
	{
		key: "finance",
		label: "Finance",
		icon: "finance",
		resources: ["accounts"],
		groups: [
			g(
				"Daily",
				j("Supplier invoices", "/app/finance/supplier-invoices"),
				// j("Pay suppliers", "/app/finance/pay-suppliers"),
				j("Collect payments", "/app/finance/collect"),
				j("Bank matching", "/app/finance/bank-matching"),
				j("Journals", "/app/finance/journals"),
				j("Sales invoices", "/app/finance/sales-invoices"),
				j("Payment reconciliation", "/app/finance/payment-reconciliation"),
			),
			g(
				"Banking",
				j("Bank transactions", "/app/finance/bank-transactions"),
				j("Bank accounts", "/app/finance/bank-accounts"),
				j("Banks", "/app/finance/banks"),
			),
			// g(
			// 	"Month end",
			// 	j("Close the month", "/app/finance/close"),
			// 	j("Accruals and deferrals", "/app/finance/accruals"),
			// 	j("Revaluation", "/app/finance/revalue"),
			// 	j("Budgets", "/app/finance/budgets"),
			// ),
			g(
				"Closing",
				j("Period closing vouchers", "/app/finance/period-closing"),
				j("Fiscal years", "/app/finance/fiscal-years"),
			),
			g(
				"Results",
				j("Financial statements", "/app/finance/statements"),
				// j("CFO cockpit", "/app/reports/cfo"),
				// j("Trace a variance", "/app/finance/variance"),
				j("General ledger", "/app/finance/reports/general-ledger"),
				j("Trial balance", "/app/finance/reports/trial-balance"),
				j("Profit and loss statement", "/app/finance/reports/profit-and-loss"),
				j("Balance sheet", "/app/finance/reports/balance-sheet"),
				j("Accounts receivable", "/app/finance/reports/receivable"),
				j("Accounts payable", "/app/finance/reports/payable"),
				j("Bank reconciliation statement", "/app/finance/reports/bank-reconciliation"),
			),
			g(
				"Setup",
				j("Chart of accounts", "/app/finance/accounts"),
				j("Cost centers", "/app/finance/cost-centers"),
				j("Currency exchange", "/app/finance/currency-exchange"),
				j("Payment terms", "/app/finance/payment-terms"),
				j("Payment terms templates", "/app/finance/payment-terms-templates"),
				j("Sales taxes and charges templates", "/app/finance/sales-tax-templates"),
				j("Purchase taxes and charges templates", "/app/finance/purchase-tax-templates"),
				j("Item tax templates", "/app/finance/item-tax-templates"),
			),
		],
	},
	{
		key: "production",
		label: "Production",
		icon: "production",
		resources: ["manufacturing"],
		groups: [
			g(
				"Plan",
				// j("Demand forecast", "/app/production/forecast"),
				// j("Production schedule", "/app/production/schedule"),
				j("Production plans", "/app/production/plan"),
				// j("Material needs", "/app/production/material-needs"),
			),
			g(
				"Make",
				j("Work orders", "/app/production/work-orders"),
				j("Shop floor", "/app/production/shop-floor"),
				j("Job cards", "/app/production/job-cards"),
				// j("Subcontracting", "/app/production/subcontracting"),
			),
			g(
				"Define",
				j("Bills of materials", "/app/production/boms"),
				j("Routings", "/app/production/routings"),
				j("Workstations", "/app/production/workstations"),
			),
		],
	},
	{
		key: "projects",
		label: "Projects",
		icon: "projects",
		resources: ["projects"],
		groups: [
			g(
				"Work",
				j("Projects", "/app/projects"),
				// j("Tasks board", "/app/projects/tasks"),
				// j("Timeline", "/app/projects/timeline"),
			),
			g(
				"Time and money",
				// j("Time", "/app/projects/time"),
				j("Expense claims", "/app/projects/expense-claims"),
				// j("Project money", "/app/projects/money"),
				// j("Bill a project", "/app/projects/bill"),
			),
		],
	},
	{
		key: "assets",
		label: "Assets",
		icon: "assets",
		resources: ["assets"],
		groups: [
			g(
				"Register",
				j("Assets", "/app/assets"),
				// j("Build an asset", "/app/assets/build"),
				j("Locations", "/app/assets/locations"),
			),
			g(
				"Care",
				j("Maintenance", "/app/assets/maintenance"),
				// j("Repairs", "/app/assets/repairs"),
				// j("Move or hand over", "/app/assets/move"),
			),
			g(
				"Value",
				j("Depreciation", "/app/assets/depreciation"),
				// j("Revalue", "/app/assets/revalue"),
				// j("Sell or scrap", "/app/assets/dispose"),
			),
		],
	},
	{
		key: "reports",
		label: "Reports",
		icon: "reports",
		resources: "any",
		groups: [
			g(
				"Find",
				j("Report catalogue", "/app/reports"),
				// j("Saved views", "/app/reports/saved"),
				// j("Ask a question", "/app/reports/ask"),
			),
			// g("Cockpits", j("CFO cockpit", "/app/reports/cfo"), j("COO cockpit", "/app/reports/coo")),
		],
	},
	{
		key: "settings",
		label: "Settings",
		icon: "settings",
		resources: ["core", "setup"],
		groups: [
			g(
				"Company",
				j("Company setup", "/app/settings/company"),
				j("People and roles", "/app/settings/people"),
				// j("Authority schedule", "/app/settings/authority"),
				// j("Regional settings", "/app/settings/regional"),
			),
			g(
				"Data",
				// j("Migration", "/app/settings/migration"),
				// j("Data check", "/app/settings/data-check"),
				j("Setup records", "/app/settings/setup-records"),
			),
			g(
				"Connections",
				// j("Connections and API", "/app/settings/connections"),
				// j("Activity log", "/app/settings/activity"),
				j("Module settings", "/app/settings/modules"),
			),
		],
	},
];

export const moduleByKey = (key: string) => MODULES.find((m) => m.key === key);

// The module a URL belongs to: the first path segment after /app (records under /app/r/ have none).
export function moduleOfPath(path: string): NavModule | undefined {
	const segment = path.split("/")[2];
	return moduleByKey(segment ?? "");
}

// The deepest menu job whose URL is a prefix of `path` (for highlighting and the breadcrumb).
export function jobOfPath(path: string, module?: NavModule): NavJob | undefined {
	let best: NavJob | undefined;
	for (const m of module ? [module] : MODULES) {
		for (const group of m.groups) {
			for (const job of group.jobs) {
				const match = path === job.to || path.startsWith(job.to + "/");
				if (match && (!best || job.to.length > best.to.length)) best = job;
			}
		}
	}
	return best;
}

// The New request menu (Proposed "New request menu", 21:436): the 6 most common asks for any role.
export const NEW_REQUESTS: (NavJob & { icon: IconName; resource: Resource | "any" })[] = [
	{ label: "Ask to buy something", to: "/app/buying/requests/new", icon: "buy", resource: "stock" },
	{ label: "Move stock", to: "/app/stock/move", icon: "stock", resource: "stock" },
	{ label: "Log time", to: "/app/projects/time/new", icon: "clock", resource: "projects" },
	{ label: "Snap a receipt", to: "/app/projects/expense-claims/new", icon: "camera", resource: "projects" },
	{ label: "Report a stop", to: "/app/production/stops/new", icon: "wrench", resource: "manufacturing" },
];
